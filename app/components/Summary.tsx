import type { ReactNode } from "react";
import type { LeaseAudit } from "../lib/lease";
import type { Floor, RiskResult } from "../lib/risk";
import { basementFlag, isBasement, leaseContradicts } from "../lib/rules";
import { coastalExposure, leaseCounts, pipeVerdict, verdictRows } from "../lib/verdicts";
import { NOTIFY_NYC_URL, TEST_KIT_URL } from "../lib/links";
import { StatusMark } from "./ui";


const EXTERNAL = { target: "_blank", rel: "noopener noreferrer" } as const;
const A = "font-bold underline decoration-2 underline-offset-[3px] hover:decoration-ink-3";

export default function Summary({
  risk,
  floor,
  rent,
  lease,
  leaseLoading,
}: {
  risk: RiskResult;
  floor: Floor | null;
  rent: number | null;
  lease: LeaseAudit | null;
  leaseLoading: boolean;
}) {
  const rows = verdictRows(risk, floor, rent, lease, leaseLoading);
  const pipe = pipeVerdict(risk.lead ?? null);

  // Only the steps that apply to this address, most urgent first.
  const flooding = risk.rainfall.category !== null || coastalExposure(risk.coastal).exposed;
  const missing = lease ? leaseCounts(lease).missing : null;
  const steps: { key: string; body: ReactNode }[] = [];
  const basementAtRisk = basementFlag(floor, risk);
  if (basementAtRisk) {
    steps.push({
      key: "exits",
      body: (
        <>
          <strong>Make sure there are two ways out of the unit</strong>, and that nothing blocks them. Report unsafe
          conditions to 311.
        </>
      ),
    });
    steps.push({
      key: "alerts-basement",
      body: (
        <>
          <strong>Get flood warnings on your phone</strong> from{" "}
          <a href={NOTIFY_NYC_URL} {...EXTERNAL} className={A}>
            Notify NYC<span className="sr-only"> (opens in a new tab)</span>
          </a>
          , so you can leave before water rises.
        </>
      ),
    });
  }
  if (!lease && !leaseLoading) {
    steps.push({
      key: "photo",
      body: (
        <>
          <a href="#lease" className={A}>Photograph the lease&apos;s flood page</a> to check it has the five items the law
          requires.
        </>
      ),
    });
  }
  if (missing === null || missing > 0 || leaseContradicts(lease, risk)) {
    steps.push({
      key: "ask",
      body: (
        <>
          <a href="#ask" className={A}>Ask the landlord in writing</a> for the flood disclosure
          {missing ? ` (${missing} missing)` : ""} and whether the unit has flooded before.
        </>
      ),
    });
  }
  if (pipe.tone === "alarm" || pipe.tone === "caution") {
    steps.push({
      key: "lead",
      body: (
        <>
          Use a lead-certified water filter, and{" "}
          <a href={TEST_KIT_URL} {...EXTERNAL} className={A}>
            order a free test kit<span className="sr-only"> (opens in a new tab)</span>
          </a>
          .
        </>
      ),
    });
  }
  if (flooding && !basementAtRisk) {
    steps.push({
      key: "alerts",
      body: (
        <>
          Get flood warnings on your phone from{" "}
          <a href={NOTIFY_NYC_URL} {...EXTERNAL} className={A}>
            Notify NYC<span className="sr-only"> (opens in a new tab)</span>
          </a>
          .
        </>
      ),
    });
  }
  if (flooding && !isBasement(floor)) {
    steps.push({
      key: "insure",
      body: (
        <>
          <a href="#insurance" className={A}>Price flood insurance</a> for your belongings. Renters insurance
          doesn&apos;t cover floods.
        </>
      ),
    });
  }

  return (
    <section id="summary" aria-labelledby="summary-heading" className="scroll-mt-20 rounded-md bg-concrete p-5 sm:p-6">
      <h2 id="summary-heading" className="font-display text-2xl font-extrabold tracking-tight">
        Before you sign
      </h2>
      <ul className="mt-3 divide-y divide-rule">
        {rows.map((r) => (
          <li key={r.id} className="flex items-start gap-3 py-2.5">
            <StatusMark tone={r.tone} className="mt-0.5" />
            <p className="min-w-0">
              <a href={`#${r.id}`} className={A}>
                {r.topic}
              </a>
              <span className="text-ink-2">: {r.text}</span>
            </p>
          </li>
        ))}
      </ul>

      {steps.length > 0 && (
        <>
          <h3 className="mt-5 font-display text-lg font-extrabold">What to do, most urgent first</h3>
          <ol className="mt-2 space-y-2.5">
            {steps.map((s, i) => (
              <li key={s.key} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="tnum mt-px grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-sm font-bold text-white"
                >
                  {i + 1}
                </span>
                <span>{s.body}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
