import Anthropic from "@anthropic-ai/sdk";
import { prettyLabel, type Floor, type RiskResult } from "../../lib/risk";
import { LEASE_ITEM_KEYS, LEASE_ITEM_LABELS, type LeaseAudit } from "../../lib/lease";

// Action pack: a landlord email asking for missing § 231-b flood disclosures, plus a 3-sentence
// Spanish summary. Live from Claude Haiku 5.5 with a structured output; deterministic template otherwise.

const MODEL = "claude-haiku-5-5";
const TIMEOUT_MS = 20_000;
const FLOORS: Floor[] = ["basement", "cellar", "ground", "upper"];

type ActionsBody = {
  address: string;
  floor: Floor | null;
  rent: number | null;
  risk: RiskResult | null;
  lease: LeaseAudit | null;
};

type ActionPack = { email: string; summary_es: string };

type Facts = {
  address: string;
  floor: Floor | null;
  rainfall: string;
  rainfall_category: number | null;
  coastal_exposed_scenarios: string[];
  fshri: number | null;
  lead_material: string | null;
  missing_231b_items: string[];
  landlord_name: string | null;
};

const OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    email: { type: "string" },
    summary_es: { type: "string" },
  },
  required: ["email", "summary_es"],
  additionalProperties: false,
} as const;

const SYSTEM = `You write two short texts for a New York City renter, using ONLY the facts JSON you are given. Never invent facts.

email: a polite, short request to the landlord for the missing NY Real Property Law § 231-b flood disclosures.
- Start with "Dear <landlord_name>," or "Dear Landlord," if landlord_name is null.
- Mention the unit address. List each item of missing_231b_items as a "- " bullet, in plain words.
- If missing_231b_items is empty, instead thank them for the disclosures and ask them to confirm they are current.
- Say you could not find these items and ask for them. No threats, no deadlines, no legal conclusions (do not say anything "was not provided" or is "required"). Do not mention the flood or lead data.
- End with "Sincerely," then "[Your name]" on its own line. Body only: no subject line.

summary_es: exactly 3 short plain-language sentences in Spanish for the tenant, Spanish words only (no English), in this order. spanish_wording gives the exact Spanish for each fact: keep its meaning, numbers and units exactly (1 pie = 1 foot); light rewording is fine, adding claims is not.
1. "Los datos sugieren que " + spanish_wording.rain + ", " + spanish_wording.sea + ". Never say the building or unit will flood.
2. spanish_wording.lead (the city record for the water service pipe).
3. Exactly ONE next step, starting "Lo más importante:". If missing_231b_items is not empty: ask the landlord in writing for the missing flood information before signing. Otherwise, if the pipe may be lead: ask for a free lead test kit or call 311.`;

function str(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim().slice(0, max);
  return s || null;
}

function rainfallWords(category: number | null): string {
  if (category === 2) return "deep flooding (1 ft or more) nearby in the city's heavy-rain model";
  if (category === 1) return "shallow street flooding (4 in to 1 ft) nearby in the city's heavy-rain model";
  return "no street flooding nearby in the city's heavy-rain model";
}

function buildFacts(body: ActionsBody): Facts {
  const risk = body.risk;
  const c = risk?.coastal;
  const scenarios: [number | null | undefined, string][] = [
    [c?.ss_cur, "storm surge now"],
    [c?.ss_50s, "storm surge 2050s"],
    [c?.ss_80s, "storm surge 2080s"],
    [c?.tid_20s, "high-tide flooding 2020s"],
    [c?.tid_50s, "high-tide flooding 2050s"],
    [c?.tid_80s, "high-tide flooding 2080s"],
  ];
  const category = typeof risk?.rainfall?.category === "number" ? risk.rainfall.category : null;
  const items = body.lease?.items;
  const missing = LEASE_ITEM_KEYS.filter((k) => !body.lease || items?.[k]?.status !== "disclosed").map(
    (k) => LEASE_ITEM_LABELS[k],
  );
  const label = str(risk?.label, 200);
  return {
    address: label ? prettyLabel(label) : body.address,
    floor: body.floor,
    rainfall: rainfallWords(category),
    rainfall_category: category,
    coastal_exposed_scenarios: scenarios.filter(([v]) => typeof v === "number").map(([, name]) => name),
    fshri: typeof c?.fshri === "number" ? c.fshri : null,
    lead_material: str(risk?.lead?.material, 80),
    missing_231b_items: missing,
    landlord_name: str(body.lease?.landlord_name, 120),
  };
}

function templateEmail(f: Facts): string {
  const greeting = `Dear ${f.landlord_name ?? "Landlord"},`;
  if (f.missing_231b_items.length === 0) {
    return `${greeting}

Thank you for including the flood disclosures required by New York Real Property Law § 231-b for the unit at ${f.address}. Could you please confirm that they are still current?

Thank you for your help.

Sincerely,
[Your name]`;
  }
  return `${greeting}

I am interested in the unit at ${f.address}. Before I sign, could you please send me the flood disclosures described in New York Real Property Law § 231-b? I could not find the following:

${f.missing_231b_items.map((i) => `- ${i}`).join("\n")}

Thank you for your help. I look forward to hearing from you.

Sincerely,
[Your name]`;
}

// Fixed Spanish wording for each fact, shared by the template and the model's input so the model never
// has to translate units or scenarios itself.
function factsEs(f: Facts): { rain: string; sea: string; lead: string } {
  const rain =
    f.rainfall_category === 2
      ? "una lluvia fuerte puede causar inundaciones profundas (1 pie o más) cerca de esta dirección"
      : f.rainfall_category === 1
        ? "una lluvia fuerte puede causar inundaciones poco profundas en la calle cerca de esta dirección"
        : "el modelo de lluvia fuerte de la ciudad no muestra inundaciones en la calle cerca de esta dirección";
  const sea =
    f.coastal_exposed_scenarios.length > 0
      ? "y que parte de la zona está en una zona de inundación costera (del mar)"
      : "y que la zona no está en una zona de inundación costera (del mar)";
  const m = f.lead_material;
  const lead =
    m === "Lead"
      ? "El registro de la ciudad indica que la tubería de agua de este edificio es de plomo."
      : m === "Galvanized Service Line Requiring Replacement"
        ? "El registro de la ciudad indica que la tubería de agua de este edificio es galvanizada y debe reemplazarse."
        : m === "Unknown - Lead Status Unknown"
          ? "El registro de la ciudad no sabe si la tubería de agua de este edificio es de plomo."
          : m === "Non-Lead"
            ? "El registro de la ciudad indica que la tubería de agua de este edificio no es de plomo."
            : "No encontramos un registro de la tubería de agua de este edificio.";
  return { rain, sea, lead };
}

function templateSummaryEs(f: Facts): string {
  const { rain, sea, lead } = factsEs(f);
  const m = f.lead_material;
  const leadRisk = m !== null && m !== "Non-Lead" && m !== "Non-Applicable";
  const next =
    f.missing_231b_items.length > 0
      ? "Lo más importante: antes de firmar, pida por escrito al propietario la información sobre inundaciones que falta (ley de NY § 231-b)."
      : leadRisk
        ? "Lo más importante: pida un kit gratis para analizar el plomo en su agua (o llame al 311)."
        : "Lo más importante: considere un seguro de inundación para inquilinos (NFIP de FEMA).";
  return `Los datos sugieren que ${rain}, ${sea}. ${lead} ${next}`;
}

async function draftLive(facts: Facts): Promise<ActionPack> {
  const client = new Anthropic();
  const response = await client.messages.create(
    {
      model: MODEL,
      max_tokens: 4000,
      system: SYSTEM,
      output_config: { effort: "low", format: { type: "json_schema", schema: OUTPUT_SCHEMA } },
      messages: [
        {
          role: "user",
          content: `Facts JSON:\n${JSON.stringify({ ...facts, spanish_wording: factsEs(facts) }, null, 2)}`,
        },
      ],
    },
    { timeout: TIMEOUT_MS, maxRetries: 0 },
  );
  if (response.stop_reason !== "end_turn") throw new Error(`stop_reason ${response.stop_reason}`);
  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("no text block");
  const out = JSON.parse(text.text) as Partial<ActionPack>;
  const email = str(out.email, 4000);
  const summary_es = str(out.summary_es, 1500);
  if (!email || !summary_es) throw new Error("empty fields");
  return { email, summary_es };
}

function reply(pack: ActionPack, source: "live" | "fallback"): Response {
  return Response.json(pack, { headers: { "X-FloodLease-Source": source, "Cache-Control": "no-store" } });
}

export async function POST(request: Request): Promise<Response> {
  let raw: Record<string, unknown>;
  try {
    raw = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Body must be JSON." }, { status: 400 });
  }
  const address = str(raw?.address, 200);
  if (!address) return Response.json({ error: "address is required." }, { status: 400 });

  const body: ActionsBody = {
    address,
    floor: FLOORS.includes(raw.floor as Floor) ? (raw.floor as Floor) : null,
    rent: typeof raw.rent === "number" && Number.isFinite(raw.rent) ? raw.rent : null,
    risk: raw.risk && typeof raw.risk === "object" ? (raw.risk as RiskResult) : null,
    lease: raw.lease && typeof raw.lease === "object" ? (raw.lease as LeaseAudit) : null,
  };
  const facts = buildFacts(body);
  const fallback = () => reply({ email: templateEmail(facts), summary_es: templateSummaryEs(facts) }, "fallback");

  if (process.env.FLOODLEASE_FORCE_FALLBACK === "1") return fallback();
  try {
    return reply(await draftLive(facts), "live");
  } catch (err) {
    console.error("[actions] live draft failed, using template:", err instanceof Error ? err.message : err);
    return fallback();
  }
}
