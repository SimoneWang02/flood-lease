// Deterministic rules for the basement banner, lead card, true-cost card and lease cross-check. No AI.
import type { LeaseAudit } from "./lease";
import type { Floor, RiskResult } from "./risk";

export type RiskLevel = "low" | "moderate" | "high";
export type LeadTone = "red" | "amber" | "green" | "gray";

export type TrueCost =
  | { kind: "uninsurable" }
  | {
      kind: "estimate";
      level: RiskLevel;
      multiplier: number;
      premiumAnnual: number;
      monthlyAdd: number;
      total: number | null;
    };

export function isBasement(floor: Floor | null): boolean {
  return floor === "basement" || floor === "cellar";
}

export function basementFlag(floor: Floor | null, risk: RiskResult | null): boolean {
  return isBasement(floor) && !!risk && risk.rainfall.category !== null;
}

// Storm-surge and high-tide exposure tiers (fshri is recovery difficulty, not exposure, so it is left out).
function coastalTiers(risk: RiskResult): number[] {
  const c = risk.coastal;
  return [c.ss_cur, c.ss_50s, c.ss_80s, c.tid_20s, c.tid_50s, c.tid_80s].filter((t): t is number => t !== null);
}

export function riskLevel(risk: RiskResult | null): RiskLevel {
  if (!risk) return "low";
  const tiers = coastalTiers(risk);
  const rain = risk.rainfall.category;
  if (rain === 2 || tiers.some((t) => t >= 4)) return "high";
  if (rain === 1 || tiers.length > 0) return "moderate";
  return "low";
}

const MULTIPLIER: Record<RiskLevel, number> = { low: 1, moderate: 2, high: 4 };
const BASE_PREMIUM_ANNUAL = 100;

export function trueCost(rent: number | null, floor: Floor | null, risk: RiskResult | null): TrueCost {
  if (isBasement(floor)) return { kind: "uninsurable" };
  const level = riskLevel(risk);
  const multiplier = MULTIPLIER[level];
  const premiumAnnual = BASE_PREMIUM_ANNUAL * multiplier;
  const monthlyAdd = premiumAnnual / 12;
  return {
    kind: "estimate",
    level,
    multiplier,
    premiumAnnual,
    monthlyAdd,
    total: rent === null ? null : rent + monthlyAdd,
  };
}

export function leadTone(material: string | null | undefined): LeadTone {
  switch (material) {
    case "Lead":
    case "Galvanized Service Line Requiring Replacement":
      return "red";
    case "Unknown - Lead Status Unknown":
      return "amber";
    case "Non-Lead":
      return "green";
    default:
      return "gray";
  }
}

// Heuristic: the lease's 1a/1b/1c quotes deny floodplain status ("not located in ... flood zone") while city data shows coastal or rain flood risk.
const DENIES_FLOODPLAIN =
  /\bnot\s+(?:(?:located|situated|within|in)\s+)+(?:an?\s+|the\s+|any\s+)?[\w\s-]{0,40}?(?:flood\s*plain|flood\s+zone|flood\s+hazard\s+area)/i;

export function leaseContradicts(lease: LeaseAudit | null, risk: RiskResult | null): boolean {
  if (!lease || !risk) return false;
  const items = lease.items;
  const quotes = [items["1a_fema_floodplain"], items["1b_sfha_100yr"], items["1c_moderate_risk_500yr"]].map(
    (item) => item?.quote ?? "",
  );
  const claimsNotInFloodplain = quotes.some((q) => DENIES_FLOODPLAIN.test(q));
  const dataShowsRisk = coastalTiers(risk).length > 0 || risk.rainfall.category !== null;
  return claimsNotInFloodplain && dataShowsRisk;
}
