import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";

// Upstream request shapes were verified live against each service; keep them as they are.
const GEOSEARCH_URL = "https://geosearch.planninglabs.nyc/v2/search";
const GEOSEARCH_REVERSE_URL = "https://geosearch.planninglabs.nyc/v2/reverse";
const FVI_URL = "https://data.cityofnewyork.us/resource/mrjc-v9pm.json";
const LEAD_URL = "https://data.cityofnewyork.us/resource/jqfp-uff7.json";
const STORMWATER_URL =
  "https://services2.arcgis.com/IsDCghZ73NgoYoz5/ArcGIS/rest/services/Moderate_Current_Sea_Levels/FeatureServer/0/query";

const TIER_FIELDS = ["ss_cur", "ss_50s", "ss_80s", "tid_20s", "tid_50s", "tid_80s"] as const;
// NYC Open Data spatial queries vary from 0.2 s to 8+ s on the same input (measured 2026-12-05),
// so a tight timeout fails lookups that would have succeeded a few seconds later.
const UPSTREAM_TIMEOUT_MS = 12000;
const MAX_ADDRESS_LENGTH = 200;
// Rough NYC bounding box, used to reject map clicks outside the city.
const NYC_BOUNDS = { minLat: 40.49, maxLat: 40.92, minLon: -74.27, maxLon: -73.68 };

type Tier = (typeof TIER_FIELDS)[number];

// null = field absent from the FVI row = not exposed in that scenario.
type Coastal = Record<Tier, number | null> & { fshri: number | null };

type Lead = { material: string; address: string | null } | null;

type RiskResult = {
  label: string | null;
  lat: number;
  lon: number;
  bbl: string | null;
  coastal: Coastal;
  rainfall: { category: number | null };
  lead: Lead;
};

type Query = { kind: "address"; address: string } | { kind: "point"; lat: number; lon: number };

type Outcome = { status: number; body: unknown; source?: "live" | "fallback"; error?: string };

function slugify(address: string): string {
  return address
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// `label` names the upstream in error messages so the server log says which step failed.
// A dropped connection ("fetch failed") or a 502/503 is retried once; timeouts and other HTTP errors are not.
async function getJson(label: string, url: string, retries = 1): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new Error(`${label} timed out after ${UPSTREAM_TIMEOUT_MS} ms`);
    }
    if (retries > 0) return getJson(label, url, retries - 1);
    throw new Error(`${label} request failed: ${err instanceof Error ? err.message : err}`);
  }
  // NYC Open Data answers "busy" with a fast 503; one quick retry usually succeeds.
  if ((res.status === 502 || res.status === 503) && retries > 0) return getJson(label, url, retries - 1);
  if (!res.ok) throw new Error(`${label} responded HTTP ${res.status}`);
  return res.json();
}

function toInt(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = Number.parseInt(String(value), 10);
  return Number.isFinite(n) ? n : null;
}

type GeoFeatures = {
  features?: {
    geometry?: { coordinates?: [number, number] };
    properties?: { label?: unknown; addendum?: { pad?: { bbl?: unknown } } };
  }[];
};

// Tax lot ID from the PAD addendum, e.g. "4099040027".
function bblOf(body: GeoFeatures): string | null {
  const bbl = body.features?.[0]?.properties?.addendum?.pad?.bbl;
  return typeof bbl === "string" && /^\d{10}$/.test(bbl) ? bbl : null;
}

function labelOf(body: GeoFeatures): string | null {
  const label = body.features?.[0]?.properties?.label;
  return typeof label === "string" && label ? label : null;
}

// The address itself matched nothing, as opposed to an upstream being down.
class NoMatchError extends Error {}

async function geocode(
  address: string,
): Promise<{ lat: number; lon: number; label: string | null; bbl: string | null }> {
  const params = new URLSearchParams({ text: address, size: "1" });
  const body = (await getJson("GeoSearch", `${GEOSEARCH_URL}?${params}`)) as GeoFeatures;
  const coords = body.features?.[0]?.geometry?.coordinates;
  if (!coords || typeof coords[0] !== "number" || typeof coords[1] !== "number") {
    throw new NoMatchError("GeoSearch returned no match");
  }
  const [lon, lat] = coords;
  return { lat, lon, label: labelOf(body), bbl: bblOf(body) };
}

// Best effort: a map click still gets a result if the nearest-address lookup fails.
async function reverseLabel(lat: number, lon: number): Promise<string | null> {
  try {
    const params = new URLSearchParams({ "point.lat": String(lat), "point.lon": String(lon), size: "1" });
    return labelOf((await getJson("GeoSearch reverse", `${GEOSEARCH_REVERSE_URL}?${params}`)) as GeoFeatures);
  } catch {
    return null;
  }
}

// Lot-level lead service line record: by BBL when known, otherwise the lot polygon under the point.
async function leadRecord(bbl: string | null, lat: number, lon: number): Promise<Lead> {
  const params = new URLSearchParams({
    $select: "tbbl,address,material",
    $where: bbl ? `tbbl='${bbl}'` : `intersects(the_geom,'POINT(${lon} ${lat})')`,
  });
  const rows = (await getJson("Lead jqfp-uff7", `${LEAD_URL}?${params}`)) as Record<string, unknown>[];
  if (!Array.isArray(rows)) throw new Error("Lead inventory returned a non-array body");
  const row = rows[0];
  if (!row || typeof row.material !== "string") return null;
  return { material: row.material, address: typeof row.address === "string" ? row.address : null };
}

async function coastalTiers(lat: number, lon: number): Promise<Coastal> {
  const params = new URLSearchParams({
    $select: ["geoid", "fshri", ...TIER_FIELDS].join(","),
    $where: `intersects(the_geom,'POINT(${lon} ${lat})')`,
  });
  const rows = (await getJson("FVI mrjc-v9pm", `${FVI_URL}?${params}`)) as Record<string, unknown>[];
  if (!Array.isArray(rows)) throw new Error("FVI returned a non-array body");
  const row = rows[0] ?? {};
  const coastal = { fshri: toInt(row.fshri) } as Coastal;
  for (const field of TIER_FIELDS) coastal[field] = toInt(row[field]);
  return coastal;
}

// The modeled flood areas follow the streets, while a geocoded address sits on the building,
// so an exact-point query misses flooding right outside the door. Search within this radius.
const RAINFALL_BUFFER_M = 30;

async function rainfallCategory(lat: number, lon: number): Promise<number | null> {
  const params = new URLSearchParams({
    geometry: `${lon},${lat}`,
    geometryType: "esriGeometryPoint",
    inSR: "4326",
    distance: String(RAINFALL_BUFFER_M),
    units: "esriSRUnit_Meter",
    outFields: "Flooding_Category",
    returnGeometry: "false",
    f: "json",
  });
  const body = (await getJson("ArcGIS stormwater", `${STORMWATER_URL}?${params}`)) as {
    error?: unknown;
    features?: { attributes?: { Flooding_Category?: unknown } }[];
  };
  // ArcGIS reports errors with HTTP 200 and an `error` object.
  if (body.error || !Array.isArray(body.features)) {
    throw new Error(`ArcGIS error: ${JSON.stringify(body.error ?? body)}`);
  }
  // Empty features = no modeled flooding nearby. Otherwise report the worst category found
  // (2 = deep beats 1 = nuisance).
  const categories = body.features
    .map((f) => toInt(f.attributes?.Flooding_Category))
    .filter((c): c is number => c !== null);
  return categories.length ? Math.max(...categories) : null;
}

async function liveRisk(query: Query): Promise<RiskResult> {
  const place =
    query.kind === "address"
      ? await geocode(query.address)
      : { lat: query.lat, lon: query.lon, label: null as string | null, bbl: null as string | null };
  const { lat, lon, bbl } = place;
  // All remaining lookups need only the coordinates (and BBL), so run them together.
  const [coastal, category, lead, label] = await Promise.all([
    coastalTiers(lat, lon),
    rainfallCategory(lat, lon),
    leadRecord(bbl, lat, lon),
    query.kind === "point" ? reverseLabel(lat, lon) : Promise.resolve(place.label),
  ]);
  return { label, lat, lon, bbl, coastal, rainfall: { category }, lead };
}

async function readFallback(slug: string): Promise<unknown | null> {
  if (!slug) return null;
  try {
    const file = path.join(process.cwd(), "data", "fallback", `${slug}.json`);
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return null;
  }
}

function parseQuery(body: unknown): Query | string {
  const b = (body ?? {}) as { address?: unknown; lat?: unknown; lon?: unknown };
  if (b.lat !== undefined || b.lon !== undefined) {
    const { lat, lon } = b;
    if (typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon)) {
      return "lat and lon must both be numbers";
    }
    const { minLat, maxLat, minLon, maxLon } = NYC_BOUNDS;
    if (lat < minLat || lat > maxLat || lon < minLon || lon > maxLon) {
      return "That point is outside New York City";
    }
    return { kind: "point", lat, lon };
  }
  if (typeof b.address !== "string" || !b.address.trim()) return "address is required";
  const address = b.address.trim();
  if (address.length > MAX_ADDRESS_LENGTH) return "address is too long";
  return { kind: "address", address };
}

async function resolve(query: Query): Promise<Outcome> {
  let failure: string;
  let noMatch = false;
  if (process.env.FLOODLEASE_FORCE_FALLBACK === "1") {
    failure = "FLOODLEASE_FORCE_FALLBACK=1";
  } else {
    try {
      return { status: 200, body: await liveRisk(query), source: "live" };
    } catch (err) {
      failure = err instanceof Error ? err.message : String(err);
      noMatch = err instanceof NoMatchError;
    }
  }

  // Saved fallbacks exist only for typed addresses, keyed by slug.
  const slug = query.kind === "address" ? slugify(query.address) : "";
  console.warn(`[api/risk] live lookup skipped or failed (${failure}); fallback "${slug || "none for map points"}"`);
  const fallback = await readFallback(slug);
  if (fallback) return { status: 200, body: fallback, source: "fallback", error: failure };
  if (noMatch) {
    return { status: 404, body: { error: "No NYC address matched that search" }, error: failure };
  }
  const error =
    query.kind === "address"
      ? `Risk lookup failed and no fallback exists for "${slug}"`
      : "Risk lookup failed for this map point";
  return { status: 502, body: { error }, error: failure };
}

// Development only: one JSON line per lookup in .floodlease/lookups.jsonl (gitignored),
// so lookups made in the browser can be reviewed later. Production stores nothing.
async function logLookup(entry: Record<string, unknown>): Promise<void> {
  if (process.env.NODE_ENV !== "development") return;
  try {
    const dir = path.join(process.cwd(), ".floodlease");
    await mkdir(dir, { recursive: true });
    await appendFile(path.join(dir, "lookups.jsonl"), `${JSON.stringify(entry)}\n`);
  } catch (err) {
    console.warn("[api/risk] could not write lookup log:", err);
  }
}

export async function POST(request: Request) {
  const started = Date.now();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Body must be JSON: {"address": "..."} or {"lat": n, "lon": n}' }, { status: 400 });
  }
  const query = parseQuery(body);
  if (typeof query === "string") {
    return Response.json({ error: query }, { status: 400 });
  }

  const outcome = await resolve(query);
  await logLookup({
    ts: new Date().toISOString(),
    input: query.kind === "address" ? { address: query.address } : { lat: query.lat, lon: query.lon },
    status: outcome.status,
    source: outcome.source ?? null,
    ms: Date.now() - started,
    ...(outcome.error ? { upstreamError: outcome.error } : {}),
    result: outcome.body,
  });

  return Response.json(outcome.body, {
    status: outcome.status,
    headers: outcome.source ? { "X-FloodLease-Source": outcome.source } : undefined,
  });
}
