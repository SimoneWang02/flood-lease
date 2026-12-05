import { LEASE_ITEM_KEYS, LEASE_ITEM_LABELS, type LeaseAudit, type LeaseItemStatus } from "../lib/lease";
import type { RiskResult } from "../lib/risk";
import { floodplainDenial, leaseContradicts } from "../lib/rules";
import { coastalExposure, leaseVerdict } from "../lib/verdicts";
import LeaseUpload from "./LeaseUpload";
import { Section, StatusMark, Verdict, type Tone } from "./ui";

// A missing disclosure is something to ask for, not a danger, so it is caution, not alarm.
const STATUS: Record<LeaseItemStatus, { word: string; tone: Tone }> = {
  disclosed: { word: "Included", tone: "clear" },
  missing: { word: "Missing", tone: "caution" },
  unclear: { word: "Can't read", tone: "neutral" },
};

const LOW_CONFIDENCE = 0.6;

// What city data shows, in words, for the "your lease says / city data shows" comparison.
function dataFinding(risk: RiskResult): string {
  const parts: string[] = [];
  if (risk.rainfall.category === 2) parts.push("deep flooding nearby in heavy rain");
  else if (risk.rainfall.category === 1) parts.push("shallow street flooding nearby in heavy rain");
  if (coastalExposure(risk.coastal).exposed) parts.push("part of the neighborhood in a coastal flood zone");
  return parts.join(", and ");
}

export default function LeaseChecklist({
  audit,
  loading,
  error,
  source,
  risk,
  onFile,
}: {
  audit: LeaseAudit | null;
  loading: boolean;
  error: string | null;
  source?: string | null;
  risk: RiskResult | null;
  onFile: (file: File) => void;
}) {
  const v = leaseVerdict(audit, loading);
  const denial = floodplainDenial(audit);
  const contradiction = leaseContradicts(audit, risk);

  return (
    <Section id="lease" title="Your lease" source={<>Source: NY Real Property Law § 231-b, in effect since June 21, 2023. Not legal advice.</>}>
      {!audit && !loading && (
        <p className="mb-4 max-w-prose text-ink-2">
          Since June 2023, New York leases must say whether the unit is in a floodplain, whether it has flooded before,
          and that renters can buy flood insurance. Take a photo of the lease page to check it has all five items.
        </p>
      )}

      {loading && (
        <p role="status" className="text-xl font-bold text-ink-2">
          Reading your lease…
        </p>
      )}

      {error && !loading && (
        <p role="alert" className="mb-4 max-w-prose font-bold text-alarm">
          {error}
        </p>
      )}

      {audit && !loading && (
        <>
          <Verdict tone={v.tone}>{v.headline}</Verdict>

          {contradiction && denial && risk && (
            <div className="mt-4 max-w-prose rounded-md bg-concrete p-4">
              <p>
                <strong>Your lease says:</strong> <q className="italic">{denial}</q>
              </p>
              <p className="mt-1">
                <strong>City data shows:</strong> {dataFinding(risk)}.
              </p>
              <p className="mt-2 text-ink-2">
                Both can be true: FEMA floodplains cover flooding from the sea and rivers, not from rain. Ask the
                landlord in writing whether the unit has ever flooded.
              </p>
            </div>
          )}

          <ul className="mt-4 max-w-prose divide-y divide-rule border-y border-rule">
            {LEASE_ITEM_KEYS.map((key) => {
              const item = audit.items[key];
              const s = STATUS[item?.status] ?? STATUS.unclear;
              return (
                <li key={key} className="flex items-start gap-3 py-3">
                  <StatusMark tone={s.tone} className="mt-0.5" />
                  <div className="min-w-0">
                    <p>
                      <span className="font-bold">{s.word}:</span> {LEASE_ITEM_LABELS[key]}
                    </p>
                    {item?.quote && (
                      <p className="mt-1 border-l-2 border-ink-3 pl-3 text-sm italic text-ink-2">
                        <q>{item.quote}</q>
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="mt-3 max-w-prose text-sm text-ink-3">
            {audit.rider_present ? "Flood disclosure section found on this page." : "No flood disclosure section found on this page."}
            {audit.landlord_name && <> Landlord named on the page: {audit.landlord_name}.</>}
            {audit.confidence < LOW_CONFIDENCE && <> The photo was hard to read; a sharper one may change this.</>}
            {source === "fallback" && <> This is a sample result: the lease reader is offline right now.</>}
          </p>
        </>
      )}

      <div className="mt-5">
        <LeaseUpload onFile={onFile} disabled={loading} />
      </div>
    </Section>
  );
}
