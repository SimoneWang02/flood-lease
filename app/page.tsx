"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import ActionPack from "./components/ActionPack";
import AddressSearch from "./components/AddressSearch";
import BasementBanner from "./components/BasementBanner";
import LeadCard from "./components/LeadCard";
import LeaseChecklist from "./components/LeaseChecklist";
import LeaseUpload from "./components/LeaseUpload";
import RiskCard from "./components/RiskCard";
import TrueCostCard from "./components/TrueCostCard";
import UnitInputs from "./components/UnitInputs";
import { FLOOD_COLORS, isRiskResult, prettyLabel, type Floor, type RiskQuery } from "./lib/risk";
import { leaseContradicts } from "./lib/rules";
import { useLeaseAudit } from "./lib/useLeaseAudit";

// Leaflet reads `window` when imported, so the map renders only in the browser.
const FloodMap = dynamic(() => import("./components/FloodMap"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-slate-600">Loading map…</div>,
});

type Lookup = { status: number; source: string | null; body: unknown; query: RiskQuery };

const EXAMPLE_ADDRESS = "120 Broadway, Manhattan";
const ERROR_ID = "lookup-error";

function errorMessage(status: number, body: unknown): string {
  const detail = (body as { error?: unknown } | null)?.error;
  if (status === 404) return "We couldn't find that address. Check the spelling or pick from the list, then try again.";
  if (status === 400 && typeof detail === "string") return detail;
  if (status === 502) return "We couldn't reach the city's flood data just now. Please try again in a moment.";
  return "Something went wrong. Please try again.";
}

export default function Home() {
  const [text, setText] = useState("");
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [loading, setLoading] = useState(false);
  const [pendingPoint, setPendingPoint] = useState<{ lat: number; lon: number } | null>(null);
  const [offline, setOffline] = useState(false);
  const [floor, setFloor] = useState<Floor | null>(null);
  const [rent, setRent] = useState<number | null>(null);
  const lease = useLeaseAudit();
  const latest = useRef(0);

  const check = useCallback(async (query: RiskQuery) => {
    const id = ++latest.current;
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
      // Keep the lookup in the URL so it can be shared or reloaded.
      const params =
        "address" in query
          ? new URLSearchParams({ address: query.address })
          : new URLSearchParams({ lat: String(query.lat), lon: String(query.lon) });
      window.history.replaceState(null, "", `?${params}`);
    } catch {
      if (id === latest.current) setOffline(true);
    } finally {
      if (id === latest.current) {
        setLoading(false);
        setPendingPoint(null);
      }
    }
  }, []);

  // Run the lookup named in the URL (?address=… or ?lat=…&lon=…) on first load.
  // The ref stops React's development double-run from calling the API twice.
  const ranFromUrl = useRef(false);
  useEffect(() => {
    if (ranFromUrl.current) return;
    ranFromUrl.current = true;
    const params = new URLSearchParams(window.location.search);
    const address = params.get("address");
    const lat = Number(params.get("lat"));
    const lon = Number(params.get("lon"));
    if (address) {
      // Syncing from the URL, an external source, on mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setText(address);
      void check({ address });
    } else if (params.has("lat") && params.has("lon") && Number.isFinite(lat) && Number.isFinite(lon)) {
      void check({ lat, lon });
    }
  }, [check]);

  const result = lookup && lookup.status === 200 && isRiskResult(lookup.body) ? lookup.body : null;
  const failed = !loading && (offline || (lookup !== null && !result));
  const mapPoint = pendingPoint ?? (result ? { lat: result.lat, lon: result.lon } : null);
  const fromMap = lookup ? "lat" in lookup.query : false;
  const shownLabel = result
    ? result.label
      ? prettyLabel(result.label)
      : `${result.lat.toFixed(5)}, ${result.lon.toFixed(5)}`
    : null;
  const addressError = failed && !offline && lookup && "address" in lookup.query && [400, 404].includes(lookup.status);

  const status = loading
    ? "Checking city flood data…"
    : result
      ? `Results for ${shownLabel} are below.`
      : "";

  return (
    <div className="min-h-full bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4 py-4 sm:px-6">
          <h1 className="text-xl font-bold tracking-tight text-blue-800">FloodLease</h1>
          <p className="text-sm text-slate-600">Flood, lead pipes and your lease, before you sign.</p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <AddressSearch
          value={text}
          onChange={setText}
          onSubmit={(address) => void check({ address })}
          loading={loading}
          errorId={addressError ? ERROR_ID : undefined}
        />
        <div className="mt-3">
          <UnitInputs floor={floor} onFloor={setFloor} rent={rent} onRent={setRent} />
        </div>
        <div className="mt-3">
          <LeaseUpload onFile={(file) => void lease.upload(file)} disabled={lease.loading} />
        </div>
        <p role="status" className="sr-only">
          {status}
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <section aria-label="Results">
            {loading && !result && (
              <p className="rounded-xl bg-white p-5 text-slate-700 shadow-sm ring-1 ring-slate-200">
                Checking city flood data…
              </p>
            )}

            {failed && (
              <div id={ERROR_ID} role="alert" className="rounded-xl bg-red-50 p-5 text-red-900 ring-1 ring-red-200">
                <p>
                  {offline
                    ? "No connection. Check your internet and try again."
                    : errorMessage(lookup?.status ?? 0, lookup?.body)}
                </p>
                {lookup && (
                  <button
                    type="button"
                    onClick={() => void check(lookup.query)}
                    className="mt-3 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-red-900 ring-1 ring-red-300 hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-700"
                  >
                    Try again
                  </button>
                )}
              </div>
            )}

            {result && !failed && (
              <div className={`transition-opacity ${loading ? "opacity-50" : ""}`}>
                {loading && <p className="mb-2 text-sm font-medium text-slate-700">Checking city flood data…</p>}
                <div className="mb-4">
                  <p className="text-sm text-slate-600">{fromMap ? "Map point near:" : "We matched your search to:"}</p>
                  <h2 className="text-lg font-semibold text-slate-900">{shownLabel}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full ${lookup?.source === "fallback" ? "bg-amber-500" : "bg-emerald-600"}`}
                      />
                      {lookup?.source === "fallback" ? "Saved data (offline copy)" : "Live city data"}
                    </span>
                    <span>Is this the right place? Check the ring on the map.</span>
                  </p>
                </div>
                <div className="space-y-4">
                  <BasementBanner floor={floor} risk={result} />
                  <RiskCard result={result} />
                  <LeadCard lead={result.lead ?? null} bbl={result.bbl} />
                  <LeaseChecklist
                    audit={lease.audit}
                    loading={lease.loading}
                    error={lease.error}
                    contradiction={leaseContradicts(lease.audit, result)}
                    source={lease.source}
                  />
                  <TrueCostCard rent={rent} floor={floor} risk={result} />
                  <ActionPack
                    address={result.label ?? text}
                    floor={floor}
                    rent={rent}
                    risk={result}
                    lease={lease.audit}
                  />
                </div>
              </div>
            )}

            {!loading && !lookup && !offline && (
              <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <h2 className="text-lg font-semibold">Check any NYC address</h2>
                <p className="mt-1 text-sm text-slate-700">
                  See what city flood data suggests near an address: from heavy rain, and from the sea now and in the
                  future. Type an address above, or click the map.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setText(EXAMPLE_ADDRESS);
                    document.getElementById("address")?.focus();
                    void check({ address: EXAMPLE_ADDRESS });
                  }}
                  className="mt-3 rounded-lg border border-slate-400 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  Try {EXAMPLE_ADDRESS}
                </button>
              </div>
            )}

            {!result && (
              <div className="mt-4">
                <LeaseChecklist
                  audit={lease.audit}
                  loading={lease.loading}
                  error={lease.error}
                  contradiction={false}
                  source={lease.source}
                />
              </div>
            )}

            {lookup && (
              <details className="mt-4 text-sm text-slate-600">
                <summary className="cursor-pointer">Raw data</summary>
                <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">
                  {JSON.stringify(lookup.body, null, 2)}
                </pre>
              </details>
            )}
          </section>

          <section aria-labelledby="map-heading">
            <h2 id="map-heading" className="sr-only">
              Flood map
            </h2>
            <div className="relative h-80 overflow-hidden rounded-xl shadow-sm ring-1 ring-slate-200 sm:h-96 lg:sticky lg:top-4 lg:h-[560px]">
              <FloodMap
                point={mapPoint}
                pending={pendingPoint !== null}
                onPick={(lat, lon) => void check({ lat, lon })}
              />
              <div className="pointer-events-none absolute right-2 top-2 z-[1000] rounded-md bg-white/95 px-2.5 py-1.5 text-xs text-slate-700 shadow-sm ring-1 ring-slate-200">
                <p className="font-medium text-slate-900">Heavy rain, about 2 in/hr (approximate)</p>
                <p className="mt-1 flex items-center gap-1.5">
                  <span aria-hidden="true" className="h-3 w-3 rounded-sm" style={{ background: FLOOD_COLORS.nuisance }} />
                  Shallow (4 in to 1 ft)
                </p>
                <p className="mt-0.5 flex items-center gap-1.5">
                  <span aria-hidden="true" className="h-3 w-3 rounded-sm" style={{ background: FLOOD_COLORS.deep }} />
                  Deep (1 ft or more)
                </p>
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-600">Click the map to check any spot.</p>
          </section>
        </div>
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 text-xs text-slate-600 sm:px-6">
        Not legal advice. Results describe the area near a location, not your building.
      </footer>
    </div>
  );
}
