import type { RiskResult } from "../lib/risk";
import { leadTone, type LeadTone } from "../lib/rules";

const TEST_KIT_URL = "https://www.nyc.gov/site/dep/water/lead-in-drinking-water-test-kit.page";

// Tones pair a colored edge with a text verdict, so color is never the only signal.
const TONE_STYLES: Record<LeadTone, string> = {
  red: "bg-red-50 border-l-8 border-l-red-600",
  amber: "bg-amber-50 border-l-8 border-l-amber-500",
  green: "bg-emerald-50 border-l-8 border-l-emerald-600",
  gray: "bg-slate-50 border-l-8 border-l-slate-300",
};

function verdict(lead: RiskResult["lead"], tone: LeadTone): string {
  if (!lead) return "No record for this lot";
  if (tone === "red") {
    return lead.material === "Lead" ? "Lead service line on record" : "Galvanized line that needs replacement";
  }
  if (tone === "amber") return "Lead status unknown";
  if (tone === "green") return "Not lead";
  return "No service line on record";
}

export default function LeadCard({ lead, bbl }: { lead: RiskResult["lead"]; bbl: string | null | undefined }) {
  const tone = leadTone(lead?.material);
  const warn = tone === "red" || tone === "amber";
  return (
    <section aria-labelledby="lead-heading" className={`rounded-xl p-5 shadow-sm ring-1 ring-slate-200 ${TONE_STYLES[tone]}`}>
      <h3 id="lead-heading" className="text-sm font-semibold text-slate-600">
        Water service line (lead pipes)
      </h3>
      <p className="mt-1 text-xl font-bold text-slate-900">{verdict(lead, tone)}</p>
      {lead && (
        <p className="mt-2 text-sm text-slate-700">
          City records for this tax lot{bbl ? ` (BBL ${bbl})` : ""}: {lead.material}.
          {lead.address && ` (listed as ${lead.address})`}
        </p>
      )}
      {warn && (
        <p className="mt-3 rounded-lg bg-white p-3 text-sm text-slate-800 ring-1 ring-slate-200">
          Until you know, use a filter certified to NSF/ANSI 53 for lead, and run cold water before drinking.
        </p>
      )}
      <p className="mt-3 text-sm">
        <a
          href={TEST_KIT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-slate-900 underline underline-offset-2 hover:text-slate-700"
        >
          Get a free lead test kit (or call 311)
        </a>
      </p>
      <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
        Source: NYC DEP lead service line inventory (NYC Open Data jqfp-uff7), lot level.
      </p>
    </section>
  );
}
