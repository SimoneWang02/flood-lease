import { FLOOD_COLORS, tierText, type RiskResult } from "../lib/risk";

// Warm scale with no blue, so blue keeps meaning "water" on the map and in the rain card.
const TIER_STYLES: Record<number, string> = {
  1: "bg-slate-100 text-slate-800 ring-slate-300",
  2: "bg-yellow-100 text-yellow-900 ring-yellow-300",
  3: "bg-amber-200 text-amber-950 ring-amber-400",
  4: "bg-orange-400 text-orange-950 ring-orange-500",
  5: "bg-red-600 text-white ring-red-700",
};

function TierBadge({ tier }: { tier: number | null }) {
  if (tier === null) {
    return (
      <span className="inline-flex rounded-md bg-white px-2 py-1 text-xs text-slate-600 ring-1 ring-slate-200">
        Not in zone
      </span>
    );
  }
  return (
    <span
      className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ring-1 ${TIER_STYLES[tier] ?? TIER_STYLES[3]}`}
    >
      {tierText(tier)}
    </span>
  );
}

function SectionLabel({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h3 id={id} className="text-sm font-semibold text-slate-600">
      {children}
    </h3>
  );
}

function Source({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">{children}</p>;
}

function firstExposure(values: [number | null, string][]): string | null {
  const hit = values.find(([v]) => v !== null);
  return hit ? hit[1] : null;
}

const RAIN = {
  deep: {
    swatch: FLOOD_COLORS.deep,
    edge: "border-l-[#0070ff] bg-blue-50/60",
    title: "Deep flooding (1 ft or more)",
    body: "In a heavy rainstorm, the city's stormwater model shows deep, connected flooding within about 100 ft of this spot.",
  },
  shallow: {
    swatch: FLOOD_COLORS.nuisance,
    edge: "border-l-[#73b2ff] bg-white",
    title: "Shallow flooding (4 in to 1 ft)",
    body: "In a heavy rainstorm, the city's stormwater model shows shallow street flooding within about 100 ft of this spot.",
  },
  none: {
    swatch: null,
    edge: "border-l-slate-200 bg-white",
    title: "No flooding shown here in this storm model",
    body: "The model shows no street flooding within about 100 ft of this spot. This is not a safety guarantee: heavier rain can flood any part of the city, especially basements.",
  },
};

function RainfallSection({ category }: { category: number | null }) {
  const rain = category === 2 ? RAIN.deep : category === 1 ? RAIN.shallow : RAIN.none;
  return (
    <section aria-labelledby="rain-heading" className={`rounded-xl border-l-8 p-5 shadow-sm ring-1 ring-slate-200 ${rain.edge}`}>
      <SectionLabel id="rain-heading">Heavy rain</SectionLabel>
      <p className="mt-1 flex items-center gap-2.5 text-2xl font-bold text-slate-900">
        {rain.swatch && (
          <span aria-hidden="true" className="h-5 w-5 shrink-0 rounded" style={{ background: rain.swatch }} />
        )}
        {rain.title}
      </p>
      <p className="mt-2 text-base text-slate-700">{rain.body}</p>
      {category !== null && (
        <p className="mt-3 rounded-lg bg-white p-3 text-sm text-slate-800 ring-1 ring-slate-200">
          <strong className="font-semibold">Basement or cellar?</strong> This flooding is most dangerous for you. Before
          you sign, ask the landlord if the unit has flooded: NY law (Real Property Law § 231-b) requires leases to
          disclose past flood damage the landlord knows or reasonably should know about.
        </p>
      )}
      <Source>
        Approximate: a storm of about 2 inches of rain per hour (2.13 in/hr) at current sea levels, checked within 30 m
        (about 100 ft). Source: NYC Stormwater Flood Maps, moderate scenario (NYC Open Data 9i7c-xyvv).
      </Source>
    </section>
  );
}

function CoastalSection({ coastal }: { coastal: RiskResult["coastal"] }) {
  const surge = firstExposure([
    [coastal.ss_cur, "now"],
    [coastal.ss_50s, "from the 2050s"],
    [coastal.ss_80s, "by the 2080s"],
  ]);
  const tidal = firstExposure([
    [coastal.tid_20s, "in the 2020s"],
    [coastal.tid_50s, "from the 2050s"],
    [coastal.tid_80s, "by the 2080s"],
  ]);
  const exposed = Boolean(surge || tidal);
  const scores = [coastal.ss_cur, coastal.ss_50s, coastal.ss_80s, coastal.tid_20s, coastal.tid_50s, coastal.tid_80s];
  const highest = Math.max(...scores.map((s) => s ?? 0));

  const rows: { name: string; cells: [string, number | null][] }[] = [
    {
      name: "Storm surge",
      cells: [
        ["Now", coastal.ss_cur],
        ["2050s", coastal.ss_50s],
        ["2080s", coastal.ss_80s],
      ],
    },
    {
      name: "High-tide flooding",
      cells: [
        ["2020s", coastal.tid_20s],
        ["2050s", coastal.tid_50s],
        ["2080s", coastal.tid_80s],
      ],
    },
  ];

  return (
    <section aria-labelledby="coastal-heading" className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <SectionLabel id="coastal-heading">Coastal flooding (from the sea)</SectionLabel>
      {exposed ? (
        <>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {coastal.ss_cur !== null || coastal.tid_20s !== null
              ? "Part of this neighborhood is in a coastal flood zone"
              : "Part of this neighborhood is expected to be in a coastal flood zone in future decades"}
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-700">
            Highest score: <TierBadge tier={highest} />
          </p>
          <ul className="mt-3 space-y-1 text-sm text-slate-700">
            <li>
              <span className="font-medium text-slate-900">Storm surge</span> (sea water pushed in by big storms):{" "}
              {surge ? `can reach part of this neighborhood ${surge}` : "not in the flood zone, now or later"}
            </li>
            <li>
              <span className="font-medium text-slate-900">High-tide flooding</span>:{" "}
              {tidal ? `can reach part of this neighborhood ${tidal}` : "not in the flood zone, now or later"}
            </li>
          </ul>

          <table className="mt-4 w-full text-left text-sm">
            <caption className="sr-only">Coastal flood scores by scenario, 1 is lowest and 5 is highest</caption>
            <tbody>
              {rows.map((row) => (
                <tr key={row.name} className="border-t border-slate-100">
                  <th scope="row" className="py-2 pr-2 align-top font-medium text-slate-700">
                    {row.name}
                  </th>
                  {row.cells.map(([period, tier]) => (
                    <td key={period} className="py-2 pr-1 align-top">
                      <span className="block text-xs text-slate-600">{period}</span>
                      <TierBadge tier={tier} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-slate-600">
            Scores combine flood exposure with how hard recovery is: 1 is lowest, 5 is highest. A low score is not the
            same as safe.
          </p>
        </>
      ) : (
        <>
          <p className="mt-1 text-lg font-semibold text-slate-900">No coastal flooding for this area in city data</p>
          <p className="mt-1 text-sm text-slate-700">
            Not in the storm-surge or high-tide flood zones, now or in future scenarios. Rain flooding is shown above.
          </p>
        </>
      )}

      <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
        <span className="font-semibold text-slate-900">Recovery difficulty: </span>
        {coastal.fshri === null ? "not available" : tierText(coastal.fshri)}
        <span className="mt-0.5 block text-xs text-slate-600">
          How hard it is to recover after a flood here. 5 is hardest. Based on income and other data for the whole
          neighborhood, not your household.
        </span>
      </div>

      <Source>
        Scores are for the neighborhood (census tract), not your building. Source: NYC Flood Vulnerability Index (NYC Open
        Data mrjc-v9pm), based on FEMA preliminary flood maps and NPCC future floodplains.
      </Source>
    </section>
  );
}

export default function RiskCard({ result }: { result: RiskResult }) {
  return (
    <div className="space-y-4">
      <RainfallSection category={result.rainfall.category} />
      <CoastalSection coastal={result.coastal} />
    </div>
  );
}
