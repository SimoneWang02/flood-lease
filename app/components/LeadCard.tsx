import type { RiskResult } from "../lib/risk";
import { pipeVerdict } from "../lib/verdicts";
import { LINK, Section, Verdict } from "./ui";

export const TEST_KIT_URL = "https://www.nyc.gov/site/dep/water/lead-in-drinking-water-test-kit.page";

const MATERIAL_WORDS: Record<string, string> = {
  Lead: "lead",
  "Galvanized Service Line Requiring Replacement": "galvanized steel that needs replacing",
  "Unknown - Lead Status Unknown": "unknown material",
  "Non-Lead": "not lead",
  "Non-Applicable": "not applicable",
};

export default function LeadCard({ lead, bbl }: { lead: RiskResult["lead"]; bbl: string | null | undefined }) {
  const v = pipeVerdict(lead);
  const warn = v.tone === "alarm" || v.tone === "caution";
  return (
    <Section
      id="pipe"
      title="Water pipe"
      source={<>Source: NYC DEP lead service line inventory, by tax lot{bbl ? ` (lot ${bbl})` : ""}.</>}
    >
      <Verdict tone={v.tone}>{v.headline}</Verdict>
      <p className="mt-2 max-w-prose text-ink-2">
        {lead
          ? `This is the pipe that brings water from the street main into the building. The city lists it as ${
              MATERIAL_WORDS[lead.material] ?? lead.material.toLowerCase()
            }.`
          : "The city's inventory has no entry for this lot, so we can't say what the pipe is made of."}
      </p>
      {warn && (
        <p className="mt-3 max-w-prose text-ink-2">
          <strong className="text-ink">Until you know more:</strong> drink and cook with water through a filter
          certified to NSF/ANSI 53 for lead, and run the cold tap before using it.
        </p>
      )}
      <p className="mt-3">
        <a href={TEST_KIT_URL} target="_blank" rel="noopener noreferrer" className={LINK}>
          Order a free lead test kit from the city
          <span className="sr-only"> (opens in a new tab)</span>
        </a>{" "}
        <span className="text-ink-2">or call 311.</span>
      </p>
    </Section>
  );
}
