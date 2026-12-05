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

// One plain sentence on why riskLevel() chose its level. Keep the branches in riskLevel()'s order.
export function riskReason(risk: RiskResult | null): string {
  if (!risk) return "There is no city flood data for this spot.";
  const tiers = coastalTiers(risk);
  const rain = risk.rainfall.category;
  if (rain === 2) return "The city's stormwater model shows deep flooding (1 foot or more) near this spot in heavy rain.";
  if (tiers.some((t) => t >= 4))
    return "The city's coastal flood index puts this area in a high storm-surge or high-tide tier, now or in a future scenario.";
  if (rain === 1) return "The city's stormwater model shows shallow street flooding (4 inches to 1 foot) near this spot in heavy rain.";
  if (tiers.length > 0)
    return "The city's coastal flood index shows some storm-surge or high-tide exposure here, now or in a future scenario.";
  return "Neither the city's stormwater model nor its coastal flood index shows flooding here.";
}

// NFIP contents-only policies are advertised from about $100 a year; the multipliers are our own rough estimate.
export const MULTIPLIER: Record<RiskLevel, number> = { low: 1, moderate: 2, high: 4 };
export const BASE_PREMIUM_ANNUAL = 100;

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

// The lease's own words denying floodplain status, if any.
export function floodplainDenial(lease: LeaseAudit | null): string | null {
  if (!lease) return null;
  const items = lease.items;
  const quotes = [items["1a_fema_floodplain"], items["1b_sfha_100yr"], items["1c_moderate_risk_500yr"]].map(
    (item) => item?.quote ?? "",
  );
  return quotes.find((q) => DENIES_FLOODPLAIN.test(q)) ?? null;
}

export function leaseContradicts(lease: LeaseAudit | null, risk: RiskResult | null): boolean {
  if (!lease || !risk) return false;
  const dataShowsRisk = coastalTiers(risk).length > 0 || risk.rainfall.category !== null;
  return floodplainDenial(lease) !== null && dataShowsRisk;
}
