"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import ActionPack from "./components/ActionPack";
import AddressSearch from "./components/AddressSearch";
import JumpBar from "./components/JumpBar";
import LeadCard from "./components/LeadCard";
import LeaseChecklist from "./components/LeaseChecklist";
import { RainSection, SeaSection } from "./components/RiskCard";
import Summary from "./components/Summary";
import TrueCostCard from "./components/TrueCostCard";
import UnitCutaway from "./components/UnitCutaway";
import { BTN_SECONDARY } from "./components/ui";
import { FLOOD_COLORS, isRiskResult, prettyLabel, type Floor, type RiskQuery } from "./lib/risk";
import { useLeaseAudit } from "./lib/useLeaseAudit";

// Leaflet reads `window` when imported, so the map renders only in the browser.
const FloodMap = dynamic(() => import("./components/FloodMap"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center bg-concrete text-ink-3">Loading the flood map…</div>,
});

type Lookup = { status: number; source: string | null; body: unknown; query: RiskQuery };

const FLOORS: Floor[] = ["basement", "cellar", "ground", "upper"];
const EXAMPLES: { label: string; address: string; floor: Floor }[] = [
  { label: "Basement in Hollis", address: "90-20 183rd St, Hollis, Queens", floor: "basement" },
  { label: "Upper floor in Forest Hills", address: "110-11 Queens Blvd, Forest Hills, Queens", floor: "upper" },
  { label: "Lower Manhattan waterfront", address: "120 Broadway, Manhattan", floor: "ground" },
];
const ERROR_ID = "lookup-error";

function errorMessage(status: number, body: unknown): string {
  const detail = (body as { error?: unknown } | null)?.error;
  if (status === 404) return "No New York City address matches that. Check the spelling, or pick one from the suggestions.";
  if (status === 400 && typeof detail === "string") return detail;
  if (status === 502) return "City flood data isn't responding. Try again in a minute.";
  return "The check didn't finish. Try again.";
}

// Keep the lookup and floor in the URL, so a result can be shared or reloaded.
function writeUrl(query: RiskQuery | null, floor: Floor | null) {
  const params = new URLSearchParams(window.location.search);
  if (query) {
    for (const k of ["address", "lat", "lon"]) params.delete(k);
    if ("address" in query) params.set("address", query.address);
    else {
      params.set("lat", String(query.lat));
      params.set("lon", String(query.lon));
    }
  }
  if (floor) params.set("floor", floor);
  else params.delete("floor");
  const qs = params.toString();
  window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
}

function MapLegend({ showRing, className, compact }: { showRing: boolean; className: string; compact?: boolean }) {
  return (
    <div className={className}>
      {compact ? (
        <p className="font-bold">Heavy-rain flooding:</p>
      ) : (
        <>
          <p className="font-bold leading-tight">Heavy-rain flooding</p>
          <p className="text-xs text-ink-3">City model, about 2 inches of rain an hour</p>
        </>
      )}
      <p className={`flex items-center gap-2 ${compact ? "" : "mt-1.5"}`}>
        <span aria-hidden="true" className="h-3 w-4 rounded-[2px]" style={{ background: FLOOD_COLORS.nuisance }} />4 inches to 1 foot
      </p>
      <p className={`flex items-center gap-2 ${compact ? "" : "mt-0.5"}`}>
        <span aria-hidden="true" className="h-3 w-4 rounded-[2px]" style={{ background: FLOOD_COLORS.deep }} />1 foot or more
      </p>
      {showRing && (
        <p className={`flex items-center gap-2 ${compact ? "" : "mt-0.5"}`}>
          <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full border-[3px] border-ink" />
          Area checked (100 feet)
        </p>
      )}
    </div>
  );
}

// Copy a link to this report (the URL holds the address and floor), or print it for legal aid.
function ShareBar() {
  const [copied, setCopied] = useState("");
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 print:hidden">
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied("Link copied");
          } catch {
            setCopied("Copy didn't work. Copy the address bar instead.");
          }
          window.setTimeout(() => setCopied(""), 3000);
        }}
        className="rounded-md border-2 border-ink-3 px-3 py-1.5 text-sm font-bold text-ink hover:border-ink"
      >
        Copy link to this report
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        className="rounded-md border-2 border-ink-3 px-3 py-1.5 text-sm font-bold text-ink hover:border-ink"
      >
        Print
      </button>
      <span role="status" className="text-sm text-ink-2">
        {copied}
      </span>
    </div>
  );
}

export default function Home() {
  const [text, setText] = useState("");
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [loading, setLoading] = useState(false);
  const [pendingPoint, setPendingPoint] = useState<{ lat: number; lon: number } | null>(null);
  const [offline, setOffline] = useState(false);
  const [floor, setFloorState] = useState<Floor | null>(null);
  const [rent, setRent] = useState<number | null>(null);
  const [debug, setDebug] = useState(false);
  const lease = useLeaseAudit();
  const latest = useRef(0);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  // Set when the person asked for a check, so the page moves to the answer (not on a URL reload).
  const revealNext = useRef<"focus" | "scroll" | null>(null);

  const setFloor = useCallback((f: Floor | null) => {
    setFloorState(f);
    writeUrl(null, f);
  }, []);

  const check = useCallback(async (query: RiskQuery, reveal: "focus" | "scroll" | null = null) => {
    const id = ++latest.current;
    revealNext.current = reveal;
    setLoading(true);
    setOffline(false);
    setPendingPoint("lat" in query ? query : null);
    try {
      const res = await fetch("/api/risk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(query),
      });
      const body: unknown = await res.json();
      if (id !== latest.current) return; // a newer lookup started meanwhile
      setLookup({ status: res.status, source: res.headers.get("X-FloodLease-Source"), body, query });
      if ("lat" in query) {
        setText(isRiskResult(body) && body.label ? prettyLabel(body.label) : "");
      }
      writeUrl(query, new URLSearchParams(window.location.search).get("floor") as Floor | null);
    } catch {
      if (id === latest.current) setOffline(true);
    } finally {
      if (id === latest.current) {
        setLoading(false);
        setPendingPoint(null);
      }
    }
  }, []);

  // Run the lookup named in the URL (?address=… or ?lat=…&lon=…, plus &floor=…) on first load.
  // The ref stops React's development double-run from calling the API twice.
  const ranFromUrl = useRef(false);
  useEffect(() => {
    if (ranFromUrl.current) return;
    ranFromUrl.current = true;
    const params = new URLSearchParams(window.location.search);
    const address = params.get("address");
    const lat = Number(params.get("lat"));
    const lon = Number(params.get("lon"));
    const f = params.get("floor") as Floor | null;
    // Syncing from the URL, an external source, on mount.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (f && FLOORS.includes(f)) setFloorState(f);
    setDebug(params.has("debug"));
    if (address) {
      setText(address);
      void check({ address });
    } else if (params.has("lat") && params.has("lon") && Number.isFinite(lat) && Number.isFinite(lon)) {
      void check({ lat, lon });
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [check]);

  const result = lookup && lookup.status === 200 && isRiskResult(lookup.body) ? lookup.body : null;

  // After a check the person asked for, bring the answer into view (and focus it, for form submits).
  useEffect(() => {
    const reveal = revealNext.current;
    const heading = resultsHeading.current;
    if (!reveal || !heading || loading) return;
    revealNext.current = null;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reveal === "focus") heading.focus({ preventScroll: true });
    heading.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  }, [lookup, loading]);

  const failed = !loading && (offline || (lookup !== null && !result));
  const mapPoint = pendingPoint ?? (result ? { lat: result.lat, lon: result.lon } : null);
  const fromMap = lookup ? "lat" in lookup.query : false;
  const shownLabel = result
    ? result.label
      ? prettyLabel(result.label)
      : `${result.lat.toFixed(5)}, ${result.lon.toFixed(5)}`
    : null;
  // "90-20 183 Street, Hollis, NY" -> "90-20 183 Street" over "Hollis, NY". Coordinates stay whole.
  const comma = result?.label && shownLabel ? shownLabel.indexOf(", ") : -1;
  const street = comma > 0 && shownLabel ? shownLabel.slice(0, comma) : shownLabel;
  const place = comma > 0 && shownLabel ? shownLabel.slice(comma + 2) : null;
  const addressError = failed && !offline && lookup && "address" in lookup.query && [400, 404].includes(lookup.status);
  const idle = !loading && !lookup && !offline;

  const status = loading ? "Checking city records…" : result ? `Results for ${shownLabel} are below.` : "";

  return (
    <div className="min-h-screen">
      <div className="px-5 pb-10 sm:px-8 lg:w-[var(--pane)] lg:px-10">
        <header className="flex items-baseline justify-between gap-4 pt-5 pb-8 sm:pt-7">
          <Link href="/" className="font-display text-[1.75rem] font-black leading-none tracking-tight">
            FloodLease
          </Link>
          <p className="text-right text-sm text-ink-3">For New York City renters</p>
        </header>

        <main>
          <h1 className="font-display text-[2.5rem] font-black leading-[1.02] tracking-tight sm:text-[3.25rem]">
            <span
              key={result ? "drained" : "high"}
              className="waterline-level"
              style={{ backgroundPositionY: result ? "12%" : "43%" }}
            >
              Could this apartment flood?
            </span>
          </h1>
          <p className="mt-3 max-w-[36rem] text-lg text-ink-2">
            Check an address against the city&apos;s flood maps and lead pipe records, and a lease against the law.
          </p>

          <div className="mt-6 print:hidden">
            <AddressSearch
              value={text}
              onChange={setText}
              onSubmit={(address) => void check({ address }, "focus")}
              loading={loading}
              errorId={addressError ? ERROR_ID : undefined}
            />
          </div>
          <p role="status" className="sr-only">
            {status}
          </p>

          {loading && !result && (
            <p className="mt-10 font-display text-2xl font-extrabold text-ink-2">Checking city records…</p>
          )}

          {failed && (
            <div id={ERROR_ID} role="alert" className="mt-10 rounded-md border-2 border-alarm bg-alarm-tint p-5">
              <p className="font-bold text-alarm">
                {offline ? "You're offline. Reconnect, then try again." : errorMessage(lookup?.status ?? 0, lookup?.body)}
              </p>
              {lookup && (
                <button type="button" onClick={() => void check(lookup.query, "focus")} className={`mt-3 ${BTN_SECONDARY}`}>
                  Try again
                </button>
              )}
            </div>
          )}

          {result && !failed && (
            <div className={`mt-12 transition-opacity ${loading ? "opacity-50" : ""}`}>
              <p className="text-ink-3">{fromMap ? "Results for the map point near" : "Results for"}</p>
              <h2
                ref={resultsHeading}
                tabIndex={-1}
                className="scroll-mt-4 font-display text-[2rem] font-black leading-tight tracking-tight focus:outline-none"
              >
                {/* The street line stands in water as deep as the model shows: dry, shallow or deep. */}
                <span
                  key={`${shownLabel}-${result.rainfall.category}`}
                  className={`block ${result.rainfall.category !== null ? "waterline-level" : ""}`}
                  style={
                    result.rainfall.category !== null
                      ? { backgroundPositionY: result.rainfall.category === 2 ? "62%" : "35%" }
                      : undefined
                  }
                >
                  {street}
                </span>
                {place && <span className="block text-xl font-extrabold text-ink-2">{place}</span>}
              </h2>
              <p className="mt-1 text-sm text-ink-3">
                {lookup?.source === "fallback"
                  ? "From a saved copy of city data. Live data didn't respond."
                  : "From live city data."}{" "}
                Wrong spot?{" "}
                <a href="#map" className="underline underline-offset-2">
                  Pick the right one on the map
                </a>
                .
              </p>
              <ShareBar />
            </div>
          )}

          {/* The floor picker: dry until there's a result, then the street water rises against it. */}
          <div className={`mt-10 transition-opacity ${loading && result ? "opacity-50" : ""}`}>
            <UnitCutaway
              floor={floor}
              onFloor={setFloor}
              category={result && !failed ? result.rainfall.category : null}
              hasResult={!!result && !failed}
            />
          </div>

          {idle && (
            <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 print:hidden">
              <p className="text-ink-2">Or try:</p>
              <ul className="flex flex-wrap gap-2">
                {EXAMPLES.map((ex) => (
                  <li key={ex.address}>
                    <button
                      type="button"
                      onClick={() => {
                        setText(ex.address);
                        setFloor(ex.floor);
                        void check({ address: ex.address }, "focus");
                      }}
                      className="rounded-md border-2 border-ink-3 px-3 py-1.5 text-sm font-bold text-ink hover:border-ink"
                    >
                      {ex.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Directly in <main>, so it stays pinned through both result blocks and the map between them. */}
          {result && !failed && (
            <JumpBar risk={result} floor={floor} rent={rent} lease={lease.audit} leaseLoading={lease.loading} />
          )}

          {result && !failed && (
            <div className={`mt-8 space-y-12 transition-opacity ${loading ? "opacity-50" : ""}`}>
              <Summary risk={result} floor={floor} rent={rent} lease={lease.audit} leaseLoading={lease.loading} />
              <RainSection category={result.rainfall.category} floor={floor} />
            </div>
          )}

          {/* One map. On phones it sits in the flow as the heavy-rain evidence; on wide screens it fills the right side. */}
          <div
            id="map"
            className={`relative mt-6 scroll-mt-16 h-60 overflow-hidden rounded-md border-2 border-ink print:hidden sm:h-80 lg:fixed lg:inset-y-0 lg:right-0 lg:left-[var(--pane)] lg:mt-0 lg:h-auto lg:rounded-none lg:border-0 lg:border-l lg:border-rule ${
              idle ? "max-lg:mt-10" : ""
            }`}
          >
            <FloodMap point={mapPoint} pending={pendingPoint !== null} onPick={(lat, lon) => void check({ lat, lon }, "scroll")} />
            <MapLegend showRing={mapPoint !== null} className="pointer-events-none absolute right-4 top-4 z-[1000] hidden rounded-md border-2 border-ink bg-white px-3 py-2 lg:block" />
            {!mapPoint && (
              <p className="pointer-events-none absolute bottom-8 left-1/2 z-[1000] -translate-x-1/2 rounded-md bg-ink px-3 py-1.5 text-sm font-bold whitespace-nowrap text-white">
                Or pick any spot on the map
              </p>
            )}
          </div>

          <MapLegend showRing={mapPoint !== null} className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm lg:hidden print:hidden" compact />

          {result && !failed && (
            <div className={`mt-10 space-y-12 transition-opacity ${loading ? "opacity-50" : ""}`}>
              <LeaseChecklist
                audit={lease.audit}
                loading={lease.loading}
                error={lease.error}
                source={lease.source}
                risk={result}
                onFile={(file) => void lease.upload(file)}
              />
              <ActionPack address={result.label ?? text} floor={floor} rent={rent} risk={result} lease={lease.audit} />
              <LeadCard lead={result.lead ?? null} bbl={result.bbl} />
              <SeaSection coastal={result.coastal} />
              <TrueCostCard rent={rent} onRent={setRent} floor={floor} risk={result} />
            </div>
          )}
        </main>

        <footer className="mt-16 border-t-2 border-ink pt-5 text-sm text-ink-3">
          <p className="max-w-prose">
            Not legal advice. Results describe the area near a location, not your building. Data from NYC Open Data, NYC
            DEP and NYC Emergency Management.
          </p>
          {debug && lookup && (
            <details className="mt-4">
              <summary className="cursor-pointer">Raw data</summary>
              <pre className="mt-2 overflow-x-auto rounded-md bg-ink p-4 text-xs text-white">
                {JSON.stringify(lookup.body, null, 2)}
              </pre>
            </details>
          )}
        </footer>
      </div>
    </div>
  );
}
