import { readFile } from "node:fs/promises";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { LEASE_AUDIT_SCHEMA, LEASE_ITEM_KEYS, type LeaseAudit } from "../../lib/lease";

// Route handlers have no body-size cap unless a proxy is configured, so 5 MB uploads pass through.
// The image is held in memory only: never stored, never logged.

const MODEL = "claude-sonnet-5-5";
const TIMEOUT_MS = 30_000;
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type AllowedType = (typeof ALLOWED_TYPES)[number];

const SYSTEM_PROMPT = `You audit one page of a New York City residential lease for the flood disclosure that New York Real Property Law § 231-b requires. The tenant photographed the page. Report what the page itself says, item by item.

The five § 231-b items:
- 1a_fema_floodplain: whether the premises are in a FEMA-designated floodplain.
- 1b_sfha_100yr: whether the premises are in a Special Flood Hazard Area (100-year floodplain).
- 1c_moderate_risk_500yr: whether the premises are in a Moderate Risk Flood Hazard Area (500-year floodplain).
- 1d_prior_flood_damage: whether the premises have had flood damage the landlord knows or reasonably should know about.
- 2_renter_flood_insurance_notice: a notice that renters can buy flood insurance (for example through FEMA's National Flood Insurance Program).

Rules for each item's status:
- "disclosed" ONLY when a verbatim quote from the page addresses the item. Copy that exact text into "quote". A statement either way counts ("is not in a floodplain" discloses the item). Never paraphrase or invent a quote.
- "unclear" when the relevant part of the page is blurry, cut off, partial, covered, or you cannot read it. Do not guess. Use the best partial quote you can read, or "".
- "missing" when the page is legible and the item is absent. Set "quote" to "".

Other fields:
- rider_present: true if the page is or contains a flood disclosure rider or section.
- unit_floor_mentioned: the floor of the unit if the page states it, else "unknown".
- landlord_name: as printed on the page, or "" if not shown.
- confidence: 0 to 1, how sure you are of the whole audit given the image quality.

If the image is not a lease page, mark every item "unclear", set rider_present to false and confidence low.`;

const client = new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 0 });

function json(body: unknown, status: number, source?: "live" | "fallback") {
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  if (source) headers["X-FloodLease-Source"] = source;
  return Response.json(body, { status, headers });
}

function isLeaseAudit(v: unknown): v is LeaseAudit {
  if (!v || typeof v !== "object") return false;
  const a = v as Partial<LeaseAudit>;
  return (
    typeof a.rider_present === "boolean" &&
    typeof a.landlord_name === "string" &&
    typeof a.confidence === "number" &&
    !!a.items &&
    LEASE_ITEM_KEYS.every((k) => typeof a.items?.[k]?.status === "string" && typeof a.items?.[k]?.quote === "string")
  );
}

async function fallback() {
  const file = path.join(process.cwd(), "data", "fallback", "lease-sample.json");
  return json(JSON.parse(await readFile(file, "utf8")), 200, "fallback");
}

export async function POST(request: Request) {
  if (process.env.FLOODLEASE_FORCE_FALLBACK === "1") {
    try {
      return await fallback();
    } catch (err) {
      console.error("lease fallback failed:", err instanceof Error ? err.message : err);
      return json({ error: "Sample lease result is unavailable." }, 502);
    }
  }

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES + 64 * 1024) {
    return json({ error: "Image is too large. The limit is 5 MB." }, 400);
  }

  let image: FormDataEntryValue | null;
  try {
    image = (await request.formData()).get("image");
  } catch {
    return json({ error: "Send the photo as multipart/form-data in the field \"image\"." }, 400);
  }
  if (!image || typeof image === "string") {
    return json({ error: "No image was sent. Attach a photo in the field \"image\"." }, 400);
  }
  if (!ALLOWED_TYPES.includes(image.type as AllowedType)) {
    return json({ error: "Use a JPEG, PNG, WebP or GIF image." }, 400);
  }
  if (image.size === 0 || image.size > MAX_BYTES) {
    return json({ error: "Image must be between 1 byte and 5 MB." }, 400);
  }

  const data = Buffer.from(await image.arrayBuffer()).toString("base64");

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 8000,
      output_config: {
        effort: "low",
        format: { type: "json_schema", schema: LEASE_AUDIT_SCHEMA as unknown as Record<string, unknown> },
      },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: image.type as AllowedType, data } },
            { type: "text", text: "Audit this lease page for the § 231-b flood disclosure items." },
          ],
        },
      ],
    });

    if (response.stop_reason !== "end_turn") {
      console.error("lease audit stopped early:", response.stop_reason);
      return json({ error: "The lease check did not finish. Try again." }, 502);
    }
    const text = response.content.find((b) => b.type === "text");
    const parsed: unknown = text ? JSON.parse(text.text) : null;
    if (!isLeaseAudit(parsed)) {
      console.error("lease audit returned an unexpected shape");
      return json({ error: "The lease check returned an unexpected result. Try again." }, 502);
    }
    return json(parsed, 200, "live");
  } catch (err) {
    if (err instanceof Anthropic.APIConnectionTimeoutError) {
      console.error("lease audit timed out");
      return json({ error: "The lease check took too long. Try again." }, 502);
    }
    if (err instanceof Anthropic.APIError) {
      console.error(`lease audit API error ${err.status}:`, err.message);
    } else {
      console.error("lease audit failed:", err instanceof Error ? err.message : err);
    }
    return json({ error: "Couldn't check the lease right now. Try again." }, 502);
  }
}
