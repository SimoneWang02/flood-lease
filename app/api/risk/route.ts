import { readFile } from "node:fs/promises";
import path from "node:path";

// Request shapes follow HANDOFF.md "Verified request shapes" exactly.
const GEOSEARCH_URL = "https://geosearch.planninglabs.nyc/v2/search";
const FVI_URL = "https://data.cityofnewyork.us/resource/mrjc-v9pm.json";
const STORMWATER_URL =
  "https://services2.arcgis.com/IsDCghZ73NgoYoz5/ArcGIS/rest/services/Moderate_Current_Sea_Levels/FeatureServer/0/query";

const TIER_FIELDS = ["ss_cur", "ss_50s", "ss_80s", "tid_20s", "tid_50s", "tid_80s"] as const;
const UPSTREAM_TIMEOUT_MS = 5000;
const MAX_ADDRESS_LENGTH = 200;

type Tier = (typeof TIER_FIELDS)[number];

// null = field absent from the FVI row = not exposed in that scenario.
type Coastal = Record<Tier, number | null> & { fshri: number | null };

type RiskResult = {
  lat: number;
  lon: number;
  coastal: Coastal;
  rainfall: { category: number | null };
};

function slugify(address: string): string {
  return address
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// `label` names the upstream in error messages so the server log says which step failed.
async function getJson(label: string, url: string): Promise<unknown> {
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
    throw new Error(`${label} request failed: ${err instanceof Error ? err.message : err}`);
  }
  if (!res.ok) throw new Error(`${label} responded HTTP ${res.status}`);
  return res.json();
}

function toInt(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = Number.parseInt(String(value), 10);
  return Number.isFinite(n) ? n : null;
}

async function geocode(address: string): Promise<{ lat: number; lon: number }> {
  const params = new URLSearchParams({ text: address, size: "1" });
  const body = (await getJson("GeoSearch", `${GEOSEARCH_URL}?${params}`)) as {
    features?: { geometry?: { coordinates?: [number, number] } }[];
  };
  const coords = body.features?.[0]?.geometry?.coordinates;
  if (!coords || typeof coords[0] !== "number" || typeof coords[1] !== "number") {
    throw new Error("GeoSearch returned no match");
  }
  const [lon, lat] = coords;
  return { lat, lon };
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

async function rainfallCategory(lat: number, lon: number): Promise<number | null> {
  const params = new URLSearchParams({
    geometry: `${lon},${lat}`,
    geometryType: "esriGeometryPoint",
    inSR: "4326",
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
  // Empty features = outside the modeled flood area.
  return toInt(body.features[0]?.attributes?.Flooding_Category);
}

async function liveRisk(address: string): Promise<RiskResult> {
  const { lat, lon } = await geocode(address);
  // Both lookups need only the coordinates, so run them together.
  const [coastal, category] = await Promise.all([
    coastalTiers(lat, lon),
    rainfallCategory(lat, lon),
  ]);
  return { lat, lon, coastal, rainfall: { category } };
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

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Body must be JSON: {"address": "..."}' }, { status: 400 });
  }
  const raw = (body as { address?: unknown } | null)?.address;
  if (typeof raw !== "string" || !raw.trim()) {
    return Response.json({ error: "address is required" }, { status: 400 });
  }
  const addr = raw.trim();
  if (addr.length > MAX_ADDRESS_LENGTH) {
    return Response.json({ error: "address is too long" }, { status: 400 });
  }
  const slug = slugify(addr);

  let failure: string;
  if (process.env.FLOODLEASE_FORCE_FALLBACK === "1") {
    failure = "FLOODLEASE_FORCE_FALLBACK=1";
  } else {
    try {
      const result = await liveRisk(addr);
      return Response.json(result, { headers: { "X-FloodLease-Source": "live" } });
    } catch (err) {
      failure = err instanceof Error ? err.message : String(err);
    }
  }

  console.warn(`[api/risk] live lookup skipped or failed (${failure}); trying fallback "${slug}"`);
  const fallback = await readFallback(slug);
  if (fallback) {
    return Response.json(fallback, { headers: { "X-FloodLease-Source": "fallback" } });
  }
  return Response.json(
    { error: `Risk lookup failed and no fallback exists for "${slug}"` },
    { status: 502 },
  );
}
