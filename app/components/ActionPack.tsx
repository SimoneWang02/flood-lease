"use client";

import { useState } from "react";
import type { Floor, RiskResult } from "../lib/risk";
import type { LeaseAudit } from "../lib/lease";
import { leaseCounts } from "../lib/verdicts";
import { BTN_PRIMARY, BTN_SECONDARY, Section } from "./ui";

type Props = {
  address: string;
  floor: Floor | null;
  rent: number | null;
  risk: RiskResult | null;
  lease: LeaseAudit | null;
};

type Pack = { email: string; source: "live" | "fallback"; forKey: string };

const SUBJECT = "Request for flood disclosures (NY Real Property Law § 231-b)";

export default function ActionPack({ address, floor, rent, risk, lease }: Props) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState("");
  if (!risk) return null;
  // A draft made for another address, or before the lease was checked, is stale.
  const key = `${address}|${lease ? JSON.stringify(lease.items) : ""}`;
  const current = pack && pack.forKey === key ? pack : null;
  const missing = lease ? leaseCounts(lease).missing : null;

  async function draft() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, floor, rent, risk, lease }),
      });
      const data = (await res.json().catch(() => null)) as { email?: string } | null;
      if (!res.ok || !data?.email) throw new Error(`status ${res.status}`);
      setPack({
        email: data.email,
        source: res.headers.get("X-FloodLease-Source") === "live" ? "live" : "fallback",
        forKey: key,
      });
      setCopied("");
    } catch {
      setError("The email couldn't be drafted. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function copyEmail(email: string) {
    try {
      await navigator.clipboard.writeText(email);
      setCopied("Copied");
    } catch {
      setCopied("Copy didn't work. Select the text and copy it.");
    }
    window.setTimeout(() => setCopied(""), 3000);
  }

  const intro =
    missing === null
      ? "Ask for the flood disclosure the law requires before you sign. A written request also leaves a record of when you asked."
      : missing > 0
        ? `Ask for the ${missing === 1 ? "item" : `${missing} items`} your lease is missing. A written request also leaves a record of when you asked.`
        : "Your lease has every item. You can still ask the landlord to confirm they're current.";

  return (
    <Section id="ask" title="Ask your landlord in writing">
      <p className="max-w-prose text-ink-2">{intro}</p>

      {!current && (
        <button type="button" onClick={draft} aria-disabled={loading} className={`mt-4 ${BTN_PRIMARY}`}>
          {loading ? "Drafting the email…" : "Draft the email"}
        </button>
      )}
      <p role="status" className="sr-only">
        {loading ? "Drafting the email" : current ? "Email drafted" : ""}
      </p>

      {error && (
        <p role="alert" className="mt-3 max-w-prose font-bold text-alarm">
          {error}
        </p>
      )}

      {current && (
        <>
          <pre
            tabIndex={0}
            aria-label="Draft email to your landlord"
            className="mt-4 max-h-80 max-w-prose overflow-y-auto whitespace-pre-wrap rounded-md border-2 border-rule bg-white p-4 font-sans leading-relaxed text-ink"
          >
            {current.email}
          </pre>
          <p className="mt-2 max-w-prose text-sm text-ink-3">
            Drafted automatically from your results. Read it, add your name, then send it.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <a
              href={`mailto:?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(current.email)}`}
              className={BTN_PRIMARY}
            >
              Open in my email app
            </a>
            <button type="button" onClick={() => copyEmail(current.email)} className={BTN_SECONDARY}>
              Copy the text
            </button>
            {copied && (
              <span aria-hidden="true" className="text-ink-2">
                {copied}
              </span>
            )}
            <span role="status" className="sr-only">
              {copied}
            </span>
          </div>
        </>
      )}
    </Section>
  );
}
