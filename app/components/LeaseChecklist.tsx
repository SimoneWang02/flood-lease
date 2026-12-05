import { LEASE_ITEM_KEYS, LEASE_ITEM_LABELS, type LeaseAudit, type LeaseItemStatus } from "../lib/lease";

// Green / red / amber, each with an icon and a word, so status never relies on color alone. No blue: blue means water.
const STATUS: Record<LeaseItemStatus, { icon: string; word: string; className: string }> = {
  disclosed: { icon: "✓", word: "Disclosed", className: "bg-green-50 text-green-800 ring-green-300" },
  missing: { icon: "✗", word: "Missing", className: "bg-red-50 text-red-800 ring-red-300" },
  unclear: { icon: "?", word: "Unclear", className: "bg-amber-50 text-amber-900 ring-amber-300" },
};

function headline(missing: number, unclear: number, total: number): string {
  if (missing > 0) return `${missing} of ${total} required disclosures missing`;
  if (unclear > 0) return `${unclear} of ${total} required disclosures unclear`;
  return `All ${total} required disclosures found`;
}

export default function LeaseChecklist({
  audit,
  loading,
  error,
  contradiction,
  source,
}: {
  audit: LeaseAudit | null;
  loading: boolean;
  error: string | null;
  contradiction: boolean;
  source?: string | null;
}) {
  if (!audit && !loading && !error) return null;

  const total = LEASE_ITEM_KEYS.length;
  const missing = audit ? LEASE_ITEM_KEYS.filter((k) => audit.items[k].status === "missing").length : 0;
  const unclear = audit ? LEASE_ITEM_KEYS.filter((k) => audit.items[k].status === "unclear").length : 0;

  return (
    <section aria-labelledby="lease-heading" className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h3 id="lease-heading" className="text-sm font-semibold text-slate-600">
        Your lease: flood disclosure check
      </h3>

      {loading && (
        <p role="status" className="mt-2 text-base text-slate-700">
          Reading your lease page…
        </p>
      )}

      {error && !loading && (
        <p role="alert" className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200">
          {error}
        </p>
      )}

      {audit && !loading && (
        <>
          {contradiction && (
            <p className="mt-3 rounded-lg border-l-8 border-l-red-600 bg-red-50 p-3 text-base font-bold text-red-900 ring-1 ring-red-200">
              <span aria-hidden="true">⚠ </span>Data suggests risk your lease doesn&apos;t mention.
            </p>
          )}

          <p className="mt-2 text-xl font-bold text-slate-900">{headline(missing, unclear, total)}</p>
          {missing > 0 && unclear > 0 && (
            <p className="mt-1 text-sm text-slate-700">
              Plus {unclear} unclear. Retake the photo closer, flat and in good light.
            </p>
          )}

          <ul className="mt-3 divide-y divide-slate-100">
            {LEASE_ITEM_KEYS.map((key) => {
              const item = audit.items[key];
              const s = STATUS[item.status] ?? STATUS.unclear;
              return (
                <li key={key} className="flex items-start gap-3 py-3">
                  <span
                    className={`inline-flex w-28 shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ring-1 ${s.className}`}
                  >
                    <span aria-hidden="true">{s.icon}</span>
                    {s.word}
                  </span>
                  <div className="min-w-0 text-sm text-slate-800">
                    <p>{LEASE_ITEM_LABELS[key]}</p>
                    {item.quote && (
                      <blockquote className="mt-1 border-l-2 border-slate-300 pl-2 text-xs italic text-slate-600">
                        “{item.quote}”
                      </blockquote>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="mt-2 text-xs text-slate-600">
            Flood rider: {audit.rider_present ? "found" : "not found"}
            {audit.landlord_name && <> · Landlord: {audit.landlord_name}</>}
            {" · "}Confidence: {Math.round(Math.min(1, Math.max(0, audit.confidence)) * 100)}%
            {source === "fallback" && <> · Sample result</>}
          </p>
        </>
      )}

      <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
        Source: NY Real Property Law § 231-b. Not legal advice.
      </p>
    </section>
  );
}
