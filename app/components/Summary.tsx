import type { ReactNode } from "react";
import type { LeaseAudit } from "../lib/lease";
import type { Floor, RiskResult } from "../lib/risk";
import { basementFlag, isBasement, leaseContradicts } from "../lib/rules";
import { coastalExposure, insuranceVerdict, leaseCounts, leaseVerdict, pipeVerdict, rainVerdict, seaVerdict } from "../lib/verdicts";
import { NOTIFY_NYC_URL } from "./BasementBanner";
import { TEST_KIT_URL } from "./LeadCard";
import { StatusMark, type Tone } from "./ui";

type Row = { href: string; topic: string; tone: Tone; text: string };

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
  const rain = rainVerdict(risk.rainfall.category, floor);
  const sea = seaVerdict(risk.coastal);
  const pipe = pipeVerdict(risk.lead ?? null);
  const leaseV = leaseVerdict(lease, leaseLoading);
  const ins = insuranceVerdict(rent, floor, risk);

  const rows: Row[] = [
    { href: "#rain", topic: "Heavy rain", tone: rain.tone, text: rain.headline },
    { href: "#lease", topic: "Your lease", tone: leaseV.tone, text: leaseV.headline },
    { href: "#pipe", topic: "Water pipe", tone: pipe.tone, text: pipe.headline },
    { href: "#sea", topic: "The sea", tone: sea.tone, text: sea.headline },
    { href: "#insurance", topic: "Insurance", tone: ins.tone, text: ins.headline },
  ];

  // Only the steps that apply to this address, most urgent first.
  const flooding = risk.rainfall.category !== null || coastalExposure(risk.coastal).exposed;
  const missing = lease ? leaseCounts(lease).missing : null;
  const steps: { key: string; body: ReactNode }[] = [];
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
  if (flooding && !basementFlag(floor, risk)) {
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
    <section aria-labelledby="summary-heading" className="rounded-md bg-concrete p-5 sm:p-6">
      <h2 id="summary-heading" className="font-display text-2xl font-extrabold tracking-tight">
        Before you sign
      </h2>
      <ul className="mt-3 divide-y divide-rule">
        {rows.map((r) => (
          <li key={r.href} className="flex items-start gap-3 py-2.5">
            <StatusMark tone={r.tone} className="mt-0.5" />
            <p className="min-w-0">
              <a href={r.href} className={A}>
                {r.topic}
              </a>
              <span className="text-ink-2">: {r.text}</span>
            </p>
          </li>
        ))}
      </ul>

      {steps.length > 0 && (
        <>
          <h3 className="mt-5 font-display text-lg font-extrabold">What to do</h3>
          <ul className="mt-2 space-y-2">
            {steps.map((s) => (
              <li key={s.key} className="flex gap-3">
                <span aria-hidden="true" className="mt-[0.45rem] h-3 w-3 shrink-0 rounded-[2px] border-2 border-ink" />
                <span>{s.body}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
