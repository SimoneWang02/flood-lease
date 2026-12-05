import Anthropic from "@anthropic-ai/sdk";
import { prettyLabel, type Floor, type RiskResult } from "../../lib/risk";
import { LEASE_ITEM_KEYS, LEASE_ITEM_LABELS, type LeaseAudit } from "../../lib/lease";

// Action pack: a landlord email asking for missing § 231-b flood disclosures.
// Live from Claude Haiku 5.5 with a structured output; deterministic template otherwise.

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

type ActionPack = { email: string };

type Facts = {
  address: string;
  missing_231b_items: string[];
  landlord_name: string | null;
};

const OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    email: { type: "string" },
  },
  required: ["email"],
  additionalProperties: false,
} as const;

const SYSTEM = `You write a short email for a New York City renter, using ONLY the facts JSON you are given. Never invent facts.

email: a polite, short request to the landlord for the missing NY Real Property Law § 231-b flood disclosures.
- Start with "Dear <landlord_name>," or "Dear Landlord," if landlord_name is null.
- Mention the unit address. List each item of missing_231b_items as a "- " bullet, in plain words.
- If missing_231b_items is empty, instead thank them for the disclosures and ask them to confirm they are current.
- Say you could not find these items and ask for them. No threats, no deadlines, no legal conclusions (do not say anything "was not provided" or is "required"). Do not mention the flood or lead data.
- End with "Sincerely," then "[Your name]" on its own line. Body only: no subject line.`;

function str(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim().slice(0, max);
  return s || null;
}

function buildFacts(body: ActionsBody): Facts {
  const items = body.lease?.items;
  const missing = LEASE_ITEM_KEYS.filter((k) => !body.lease || items?.[k]?.status !== "disclosed").map(
    (k) => LEASE_ITEM_LABELS[k],
  );
  const label = str(body.risk?.label, 200);
  return {
    address: label ? prettyLabel(label) : body.address,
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
          content: `Facts JSON:\n${JSON.stringify(facts, null, 2)}`,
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
  if (!email) throw new Error("empty email");
  return { email };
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
  const fallback = () => reply({ email: templateEmail(facts) }, "fallback");

  if (process.env.FLOODLEASE_FORCE_FALLBACK === "1") return fallback();
  try {
    return reply(await draftLive(facts), "live");
  } catch (err) {
    console.error("[actions] live draft failed, using template:", err instanceof Error ? err.message : err);
    return fallback();
  }
}
