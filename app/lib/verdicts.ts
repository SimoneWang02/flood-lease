// One plain-language verdict per finding, shared by the summary and the detail sections, so the two
// never disagree. Deterministic rules, no AI.
import type { Tone } from "../components/ui";
import { LEASE_ITEM_KEYS, type LeaseAudit } from "./lease";
import type { Floor, RiskResult } from "./risk";
import { isBasement, leadTone, leaseContradicts, trueCost } from "./rules";

export type Verdict = { tone: Tone; headline: string };

// Life safety gets the alarm tone: deep rain flooding is deadly below street level, so the floor matters.
export function rainVerdict(category: number | null, floor: Floor | null): Verdict {
  if (category === 2) {
    return {
      tone: floor === null || isBasement(floor) ? "alarm" : "caution",
      headline: "Deep flooding nearby in heavy rain (1 foot or more)",
    };
  }
  if (category === 1) return { tone: "caution", headline: "Shallow street flooding nearby in heavy rain (4 inches to 1 foot)" };
  return { tone: "clear", headline: "No street flooding shown nearby in the city's heavy-rain model" };
}

export function coastalExposure(c: RiskResult["coastal"]) {
  const now = c.ss_cur !== null || c.tid_20s !== null;
  const later = [c.ss_50s, c.ss_80s, c.tid_50s, c.tid_80s].some((v) => v !== null);
  const highest = Math.max(0, ...[c.ss_cur, c.ss_50s, c.ss_80s, c.tid_20s, c.tid_50s, c.tid_80s].map((v) => v ?? 0));
  return { now, later, exposed: now || later, highest };
}

export function seaVerdict(c: RiskResult["coastal"]): Verdict {
  const { now, exposed } = coastalExposure(c);
  if (now) return { tone: "caution", headline: "Part of this neighborhood is in a coastal flood zone today" };
  if (exposed) return { tone: "caution", headline: "Part of this neighborhood is expected to be in a coastal flood zone in future decades" };
  return { tone: "clear", headline: "Not in a coastal flood zone, now or in the 2050s and 2080s" };
}

export function pipeVerdict(lead: RiskResult["lead"]): Verdict {
  const tone = leadTone(lead?.material);
  if (!lead) return { tone: "neutral", headline: "No city record of the water pipe for this lot" };
  if (tone === "red") {
    return {
      tone: "caution",
      headline:
        lead.material === "Lead"
          ? "City records list a lead water pipe"
          : "City records list a galvanized water pipe that needs replacing",
    };
  }
  if (tone === "amber") return { tone: "caution", headline: "City records don't know if the water pipe is lead" };
  if (tone === "green") return { tone: "clear", headline: "City records list the water pipe as not lead" };
  return { tone: "neutral", headline: "No water pipe on record for this lot" };
}

export function leaseCounts(audit: LeaseAudit) {
  const statuses = LEASE_ITEM_KEYS.map((k) => audit.items[k]?.status ?? "unclear");
  return {
    total: LEASE_ITEM_KEYS.length,
    missing: statuses.filter((s) => s === "missing").length,
    unclear: statuses.filter((s) => s === "unclear").length,
  };
}

export function leaseVerdict(audit: LeaseAudit | null, loading: boolean): Verdict {
  if (loading) return { tone: "neutral", headline: "Reading your lease…" };
  if (!audit) return { tone: "neutral", headline: "Not checked yet. Add a photo of the lease's flood page" };
  const { total, missing, unclear } = leaseCounts(audit);
  if (missing > 0) return { tone: "caution", headline: `${missing} of ${total} required flood disclosures missing` };
  if (unclear > 0) return { tone: "neutral", headline: `${unclear} of ${total} required flood disclosures hard to read` };
  return { tone: "clear", headline: `All ${total} required flood disclosures are there` };
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export const money = (n: number) => usd.format(Math.round(n));

export function insuranceVerdict(rent: number | null, floor: Floor | null, risk: RiskResult): Verdict {
  const cost = trueCost(rent, floor, risk);
  if (cost.kind === "uninsurable") return { tone: "caution", headline: "Belongings in a basement are largely uninsurable" };
  if (cost.total !== null) {
    return { tone: "neutral", headline: `About ${money(cost.total)} a month with flood insurance` };
  }
  return { tone: "neutral", headline: `Flood insurance for your belongings: about ${money(cost.premiumAnnual)} a year` };
}

// One row per finding, in page order: the summary lists them and the jump bar marks them.
export type VerdictRow = { id: string; topic: string; short: string; tone: Tone; text: string };

export function verdictRows(
  risk: RiskResult,
  floor: Floor | null,
  rent: number | null,
  lease: LeaseAudit | null,
  leaseLoading: boolean,
): VerdictRow[] {
  const rain = rainVerdict(risk.rainfall.category, floor);
  const leaseV = leaseVerdict(lease, leaseLoading);
  const pipe = pipeVerdict(risk.lead ?? null);
  const sea = seaVerdict(risk.coastal);
  const ins = insuranceVerdict(rent, floor, risk);
  return [
    { id: "rain", topic: "Heavy rain", short: "Rain", tone: rain.tone, text: rain.headline },
    {
      id: "lease",
      topic: "Your lease",
      short: "Lease",
      tone: leaseV.tone,
      // The most useful lease finding: "not in a floodplain" is true of the sea, not of rain.
      text:
        lease && leaseContradicts(lease, risk) && risk.rainfall.category !== null
          ? `Says it's not in a floodplain, but that covers the sea, not rain. ${leaseV.headline}`
          : leaseV.headline,
    },
    { id: "pipe", topic: "Water pipe", short: "Water pipe", tone: pipe.tone, text: pipe.headline },
    { id: "sea", topic: "The sea", short: "Sea", tone: sea.tone, text: sea.headline },
    { id: "insurance", topic: "Insurance", short: "Insurance", tone: ins.tone, text: ins.headline },
  ];
}
