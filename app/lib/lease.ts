// Lease flood-disclosure audit (NY Real Property Law § 231-b): shared types and the JSON schema
// that /api/lease sends to Claude as a structured output.

export const LEASE_ITEM_KEYS = [
  "1a_fema_floodplain",
  "1b_sfha_100yr",
  "1c_moderate_risk_500yr",
  "1d_prior_flood_damage",
  "2_renter_flood_insurance_notice",
] as const;

export type LeaseItemKey = (typeof LEASE_ITEM_KEYS)[number];
export type LeaseItemStatus = "disclosed" | "missing" | "unclear";

export type LeaseAudit = {
  rider_present: boolean;
  items: Record<LeaseItemKey, { status: LeaseItemStatus; quote: string }>;
  unit_floor_mentioned: "basement" | "cellar" | "ground" | "upper" | "unknown";
  landlord_name: string;
  confidence: number;
};

// Plain-language names for each § 231-b item, for the checklist and the email.
export const LEASE_ITEM_LABELS: Record<LeaseItemKey, string> = {
  "1a_fema_floodplain": "Whether the unit is in a FEMA floodplain",
  "1b_sfha_100yr": "Whether it is in a Special Flood Hazard Area (100-year floodplain)",
  "1c_moderate_risk_500yr": "Whether it is in a Moderate Risk Flood Hazard Area (500-year floodplain)",
  "1d_prior_flood_damage": "Past flood damage the landlord knows or reasonably should know about",
  "2_renter_flood_insurance_notice": "Notice that renters can buy flood insurance (FEMA's NFIP)",
};

const itemSchema = {
  type: "object",
  properties: {
    status: { type: "string", enum: ["disclosed", "missing", "unclear"] },
    quote: { type: "string" },
  },
  required: ["status", "quote"],
  additionalProperties: false,
} as const;

export const LEASE_AUDIT_SCHEMA = {
  type: "object",
  properties: {
    rider_present: { type: "boolean" },
    items: {
      type: "object",
      properties: Object.fromEntries(LEASE_ITEM_KEYS.map((k) => [k, itemSchema])),
      required: [...LEASE_ITEM_KEYS],
      additionalProperties: false,
    },
    unit_floor_mentioned: { type: "string", enum: ["basement", "cellar", "ground", "upper", "unknown"] },
    landlord_name: { type: "string" },
    confidence: { type: "number" },
  },
  required: ["rider_present", "items", "unit_floor_mentioned", "landlord_name", "confidence"],
  additionalProperties: false,
} as const;
