"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Floor, RiskResult } from "../lib/risk";
import type { LeaseAudit } from "../lib/lease";

type Props = {
  address: string;
  floor: Floor | null;
  rent: number | null;
  risk: RiskResult | null;
  lease: LeaseAudit | null;
};

type Pack = { email: string; summary_es: string; source: "live" | "fallback"; forAddress: string };

const LEAD_KIT_URL = "https://www.nyc.gov/site/dep/water/lead-in-drinking-water-test-kit.page";
const SUBJECT = "Request for flood disclosures (NY Real Property Law § 231-b)";

const FOCUS = "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2";
const PRIMARY = `rounded-lg bg-blue-700 px-4 py-2 font-medium text-white shadow-sm hover:bg-blue-800 aria-disabled:cursor-wait aria-disabled:opacity-70 ${FOCUS}`;
const SECONDARY = `inline-flex items-center rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-900 ring-1 ring-slate-300 hover:bg-slate-50 ${FOCUS}`;

// speechSynthesis never appears or disappears at runtime, so a no-op subscription is enough.
const noSubscribe = () => () => {};
const hasSpeech = () => "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
const noSpeechOnServer = () => false;

export default function ActionPack({ address, floor, rent, risk, lease }: Props) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const canSpeak = useSyncExternalStore(noSubscribe, hasSpeech, noSpeechOnServer);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Stop reading aloud when the card goes away.
  useEffect(() => () => {
    if (utteranceRef.current) window.speechSynthesis.cancel();
  }, []);

  if (!risk) return null;
  // A draft made for an earlier search is stale.
  const current = pack && pack.forAddress === address ? pack : null;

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
      const data = (await res.json().catch(() => null)) as { email?: string; summary_es?: string } | null;
      if (!res.ok || !data?.email || !data.summary_es) throw new Error(`status ${res.status}`);
      setPack({
        email: data.email,
        summary_es: data.summary_es,
        source: res.headers.get("X-FloodLease-Source") === "live" ? "live" : "fallback",
        forAddress: address,
      });
      setCopied("");
    } catch {
      setError("Could not draft the email right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function copyEmail(email: string) {
    try {
      await navigator.clipboard.writeText(email);
      setCopied("Copied");
    } catch {
      setCopied("Could not copy. Select the text and copy it.");
    }
    window.setTimeout(() => setCopied(""), 3000);
  }

  function speak(text: string) {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "es-US";
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("es"));
    if (voice) u.voice = voice;
    // cancel() fires "error" on the previous utterance; only the current one may clear the state.
    const done = () => {
      if (utteranceRef.current === u) {
        utteranceRef.current = null;
        setSpeaking(false);
      }
    };
    u.onend = done;
    u.onerror = done;
    utteranceRef.current = u;
    setSpeaking(true);
    synth.speak(u);
  }

  function stop() {
    utteranceRef.current = null;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }

  return (
    <section aria-labelledby="actions-heading" className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h3 id="actions-heading" className="text-sm font-semibold text-slate-600">
        Take action
      </h3>

      <button type="button" onClick={draft} aria-disabled={loading} className={`mt-3 ${PRIMARY}`}>
        {loading ? "Drafting…" : "Draft landlord email + Spanish summary"}
      </button>
      <p role="status" className="sr-only">
        {loading ? "Drafting the email and Spanish summary" : ""}
      </p>

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200">
          {error}
        </p>
      )}

      {current && (
        <>
          <h4 id="actions-email-heading" className="mt-5 text-base font-semibold text-slate-900">
            Email to your landlord
          </h4>
          <pre
            tabIndex={0}
            aria-labelledby="actions-email-heading"
            className={`mt-2 max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 font-sans text-sm leading-relaxed text-slate-800 ring-1 ring-slate-200 ${FOCUS}`}
          >
            {current.email}
          </pre>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => copyEmail(current.email)} className={SECONDARY}>
              Copy email
            </button>
            <a
              href={`mailto:?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(current.email)}`}
              className={SECONDARY}
            >
              Open in email app
            </a>
            {copied && (
              <span aria-hidden="true" className="text-sm text-slate-600">
                {copied}
              </span>
            )}
            <span role="status" className="sr-only">
              {copied}
            </span>
          </div>

          <h4 className="mt-5 text-base font-semibold text-slate-900">
            Summary in Spanish (<span lang="es">resumen en español</span>)
          </h4>
          <p lang="es" className="mt-2 text-base leading-relaxed text-slate-800">
            {current.summary_es}
          </p>
          {canSpeak && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => speak(current.summary_es)} className={SECONDARY}>
                Explain in <span lang="es">&nbsp;Español</span>
              </button>
              {speaking && (
                <button type="button" onClick={stop} className={SECONDARY}>
                  Stop
                </button>
              )}
            </div>
          )}
        </>
      )}

      <p className="mt-5">
        <a
          href={LEAD_KIT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`font-medium text-blue-700 underline underline-offset-2 hover:text-blue-800 ${FOCUS} rounded`}
        >
          Get a free lead test kit (or call 311)
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </p>

      {current && (
        <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
          Email drafted by {current.source === "live" ? "Claude Haiku 5.5" : "Template"}. Review before sending. Not
          legal advice.
        </p>
      )}
    </section>
  );
}
