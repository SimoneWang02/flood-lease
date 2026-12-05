import { tierText, type Floor, type RiskResult } from "../lib/risk";
import { isBasement } from "../lib/rules";
import { coastalExposure, rainVerdict, seaVerdict } from "../lib/verdicts";
import { Section, Verdict } from "./ui";

export function RainSection({ category, floor }: { category: number | null; floor: Floor | null }) {
  const v = rainVerdict(category, floor);
  const legalization = category !== null && isBasement(floor);
  const body =
    category === 2
      ? "In a heavy rainstorm, the city's model shows water a foot or more deep, spread across connected streets, within about 100 feet of this spot."
      : category === 1
        ? "In a heavy rainstorm, the city's model shows shallow water on the street within about 100 feet of this spot."
        : "The model shows no street flooding within about 100 feet. That's not a guarantee: heavier rain can flood any part of the city, especially basements.";
  return (
    <Section
      id="rain"
      title="Heavy rain"
      source={
        <>
          A storm of about 2 inches of rain an hour, at today&apos;s sea level, checked within 30 m (about 100 feet) of
          the point. Approximate: it shows the street, not your building. Source: NYC Stormwater Flood Maps, moderate
          scenario.
          {legalization && (
            <>
              {" "}
              Basement legalization: Department of Buildings proposed rule (Dec 3, 2026) under Local Law 126 of 2024.
              Approximate: we use this stormwater map in place of the city&apos;s official 10-year rainfall flood area,
              which isn&apos;t published as open data.
            </>
          )}
        </>
      }
    >
      <div className="max-w-prose">
          <Verdict tone={v.tone}>{v.headline}</Verdict>
          <p className="mt-2 text-ink-2">{body}</p>
          {legalization && (
            <p className="mt-3 text-ink-2">
              <strong className="text-ink">It may never become a legal apartment.</strong> The city&apos;s plan to make
              basement apartments legal leaves out places that flood like this one. For advice on your rights as a
              tenant, call 311 and ask for the Tenant Helpline.
            </p>
          )}
          {category !== null && floor === null && (
            <p className="mt-3 text-ink-2">
              <strong className="text-ink">Below street level?</strong> This is most dangerous in a basement or cellar.
              Choose the floor above to see what it means for this unit.
            </p>
          )}
      </div>
    </Section>
  );
}

// Warm scale with no blue, so blue keeps meaning "water".
const TIER_STYLES: Record<number, string> = {
  1: "bg-concrete text-ink",
  2: "bg-[#fdf0c4] text-ink",
  3: "bg-[#f6cf7a] text-ink",
  4: "bg-[#e8893a] text-ink",
  5: "bg-[#9f2a1c] text-white",
};

function Tier({ tier }: { tier: number | null }) {
  if (tier === null) return <span className="text-sm text-ink-3">Not in zone</span>;
  return (
    <span className={`inline-block rounded-sm px-1.5 py-0.5 text-sm font-bold ${TIER_STYLES[tier] ?? TIER_STYLES[3]}`}>
      {tierText(tier)}
    </span>
  );
}

function RecoveryNote({ fshri }: { fshri: number | null }) {
  if (fshri === null) return null;
  return (
    <p className="mt-4 max-w-prose text-ink-2">
      <strong className="text-ink">How hard recovery would be here:</strong> {tierText(fshri).toLowerCase()}, based
      on income and other census data for the neighborhood, not your household.
    </p>
  );
}

export function SeaSection({ coastal }: { coastal: RiskResult["coastal"] }) {
  const v = seaVerdict(coastal);
  const { exposed } = coastalExposure(coastal);
  const rows: { name: string; cells: [string, number | null][] }[] = [
    { name: "Storm surge", cells: [["Now", coastal.ss_cur], ["2050s", coastal.ss_50s], ["2080s", coastal.ss_80s]] },
    { name: "High-tide flooding", cells: [["2020s", coastal.tid_20s], ["2050s", coastal.tid_50s], ["2080s", coastal.tid_80s]] },
  ];
  return (
    <Section
      id="sea"
      title="Flooding from the sea"
      source={
        <>
          Scores are for the census tract, not your building. The map shows rain flooding only. Source: NYC Flood
          Vulnerability Index, based on FEMA
          preliminary flood maps and the NPCC&apos;s future floodplains.
        </>
      }
    >
      <Verdict tone={v.tone}>{v.headline}</Verdict>
      {exposed ? (
        <>
          <p className="mt-2 max-w-prose text-ink-2">
            Storm surge is sea water pushed inland by big storms like Sandy. Scores run from 1 to 5 and also weigh how
            hard recovery would be, so a low score is not the same as safe.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[22rem] text-left">
              <caption className="sr-only">Coastal flood scores by scenario, from 1 (lowest) to 5 (highest)</caption>
              <thead>
                <tr className="text-sm text-ink-3">
                  <th scope="col" className="pb-2 pr-3 font-normal">
                    <span className="sr-only">Type</span>
                  </th>
                  <th scope="col" className="pb-2 pr-3 font-normal">Today</th>
                  <th scope="col" className="pb-2 pr-3 font-normal">2050s</th>
                  <th scope="col" className="pb-2 font-normal">2080s</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.name} className="border-t border-rule">
                    <th scope="row" className="py-2.5 pr-3 align-top font-bold">
                      {row.name}
                    </th>
                    {row.cells.map(([period, tier]) => (
                      <td key={period} className="py-2.5 pr-3 align-top">
                        <Tier tier={tier} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="mt-2 max-w-prose text-ink-2">Storm surge and high-tide flooding don&apos;t reach this area in any city scenario.</p>
      )}
      {/* Recovery difficulty only matters where the sea reaches; elsewhere it reads as a false alarm. */}
      {exposed && <RecoveryNote fshri={coastal.fshri} />}
    </Section>
  );
}
