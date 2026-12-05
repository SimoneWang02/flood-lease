// Shared types and plain-language helpers for /api/risk results.

// Material values in DEP's lead service line inventory (NYC Open Data jqfp-uff7).
export type LeadMaterial =
  | "Lead"
  | "Galvanized Service Line Requiring Replacement"
  | "Unknown - Lead Status Unknown"
  | "Non-Lead"
  | "Non-Applicable";

export type Floor = "basement" | "cellar" | "ground" | "upper";

export type RiskResult = {
  label?: string | null;
  lat: number;
  lon: number;
  // Tax lot ID from GeoSearch (PAD addendum), e.g. "4099040027".
  bbl?: string | null;
  // Lot-level service line record; null when the lot has no record. `address` is the inventory's own address.
  lead?: { material: LeadMaterial | string; address: string | null } | null;
  coastal: {
    fshri: number | null;
    ss_cur: number | null;
    ss_50s: number | null;
    ss_80s: number | null;
    tid_20s: number | null;
    tid_50s: number | null;
    tid_80s: number | null;
  };
  rainfall: { category: number | null };
};

export type RiskQuery = { address: string } | { lat: number; lon: number };

export function isRiskResult(body: unknown): body is RiskResult {
  const b = body as RiskResult | null;
  return !!b && typeof b.lat === "number" && typeof b.lon === "number" && !!b.coastal && !!b.rainfall;
}

// Flood Vulnerability Index tiers (1–5) as published for each census tract.
export const TIER_LABELS: Record<number, string> = {
  1: "Very low",
  2: "Low",
  3: "Moderate",
  4: "High",
  5: "Very high",
};

// "283 FLATBUSH AVENUE, Brooklyn, NY, USA" -> "283 Flatbush Avenue, Brooklyn, NY"
export function prettyLabel(label: string): string {
  return label
    .replace(/,\s*USA$/, "")
    .split(" ")
    .map((word) => {
      const comma = word.endsWith(",") ? "," : "";
      const core = comma ? word.slice(0, -1) : word;
      return /^[A-Z0-9'.-]+$/.test(core) && /[A-Z]{2}/.test(core) && core !== "NY"
        ? core.charAt(0) + core.slice(1).toLowerCase() + comma
        : word;
    })
    .join(" ");
}

// "Low (2 of 5)"
export function tierText(tier: number): string {
  return `${TIER_LABELS[tier] ?? "Score"} (${tier} of 5)`;
}

// Colors match the official legend of NYC DEP's stormwater flood map.
export const FLOOD_COLORS = { nuisance: "#73b2ff", deep: "#0070ff" } as const;
