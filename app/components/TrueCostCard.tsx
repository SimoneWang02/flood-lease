"use client";

import { useId, useState, type ReactNode } from "react";
import type { Floor, RiskResult } from "../lib/risk";
import { BASE_PREMIUM_ANNUAL, MULTIPLIER, riskReason, trueCost, type RiskLevel } from "../lib/rules";
import { insuranceVerdict, money } from "../lib/verdicts";
import { LINK, Section, Verdict } from "./ui";

const LEVELS: RiskLevel[] = ["low", "moderate", "high"];
const LEVEL_LABEL: Record<RiskLevel, string> = { low: "Low", moderate: "Moderate", high: "High" };
// The warm scale RiskCard uses for tiers, with no blue: blue means water on this page.
const LEVEL_TAG: Record<RiskLevel, string> = {
  low: "bg-concrete text-ink",
  moderate: "bg-[#fdf0c4] text-ink",
  high: "bg-[#e8893a] text-ink",
};

// The ⓘ button. It opens the explanation inline rather than in a hover tooltip, so it works with touch,
// the keyboard and screen readers.
function InfoToggle({ open, onToggle, controls }: { open: boolean; onToggle: () => void; controls: string }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      aria-label="How this estimate is calculated"
      title="How this estimate is calculated"
      onClick={onToggle}
      className={`-my-1.5 ml-0.5 inline-grid h-8 w-8 place-items-center rounded-full align-middle transition-colors ${
        open ? "bg-ink text-white" : "text-ink-2 hover:bg-concrete hover:text-ink"
      }`}
    >
      <svg viewBox="0 0 20 20" aria-hidden="true" className="h-5 w-5">
        <circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <rect x="9.1" y="8.6" width="1.8" height="6" rx="0.9" fill="currentColor" />
        <circle cx="10" cy="5.9" r="1.15" fill="currentColor" />
      </svg>
    </button>
  );
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden="true"
        className="tnum mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-white text-sm font-bold"
      >
        {n}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}

// Step by step, the estimate for this address, highlighting the risk level it got and why.
function HowWeEstimate({ id, open, risk, level }: { id: string; open: boolean; risk: RiskResult; level: RiskLevel }) {
  const annual = BASE_PREMIUM_ANNUAL * MULTIPLIER[level];
  return (
    <dd id={id} hidden={!open} className="col-span-2 mt-3 rounded-md bg-concrete p-4">
      <p className="font-bold">How we estimate this</p>
      <ol className="mt-3 space-y-4">
        <Step n={1}>
          Start at <strong className="tnum">{money(BASE_PREMIUM_ANNUAL)} a year</strong>, the advertised starting price
          of an NFIP contents-only policy.
        </Step>
        <Step n={2}>
          Multiply by this area&apos;s flood risk.
          <ul className="mt-2 divide-y divide-rule overflow-hidden rounded-md border border-rule bg-white">
            {LEVELS.map((l) => {
              const current = l === level;
              return (
                <li
                  key={l}
                  aria-current={current ? "true" : undefined}
                  className={`flex items-center justify-between gap-3 px-3 py-2 ${current ? "bg-ink font-bold text-white" : "text-ink-2"}`}
                >
                  <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="whitespace-nowrap">
                      {LEVEL_LABEL[l]} <span className="tnum">×{MULTIPLIER[l]}</span>
                    </span>
                    {current && (
                      <span className="rounded-sm bg-white px-1.5 py-0.5 text-sm font-bold text-ink">This address</span>
                    )}
                  </span>
                  <span className="tnum whitespace-nowrap">{money(BASE_PREMIUM_ANNUAL * MULTIPLIER[l])} a year</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-ink-2">
            <strong className="text-ink">Why {level}:</strong> {riskReason(risk)}
          </p>
        </Step>
        <Step n={3}>
          Divide by 12: <span className="tnum">{money(annual)} ÷ 12</span> = about{" "}
          <strong className="tnum">{money(annual / 12)} a month</strong>.
        </Step>
      </ol>
    </dd>
  );
}

function RentInput({ rent, onRent }: { rent: number | null; onRent: (r: number | null) => void }) {
  const id = useId();
  // Keep the raw text so "1,850" or a half-typed number isn't rewritten under the cursor.
  const [text, setText] = useState(rent === null ? "" : String(rent));
  return (
    <div className="mt-4">
      <label htmlFor={id} className="block font-bold">
        Monthly rent <span className="font-normal text-ink-3">(optional)</span>
      </label>
      <div className="mt-1.5 flex w-48 items-center rounded-md border-2 border-ink-3 bg-white focus-within:border-ink">
        <span aria-hidden="true" className="pl-3 text-ink-3">
          $
        </span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="2,400"
          value={text}
          onChange={(e) => {
            const raw = e.target.value;
            setText(raw);
            const n = Number(raw.replace(/[$,\s]/g, ""));
            onRent(raw.trim() === "" || !Number.isFinite(n) || n <= 0 ? null : n);
          }}
          className="tnum w-full bg-transparent px-2 py-2.5 placeholder:text-ink-3 focus:outline-none"
        />
      </div>
    </div>
  );
}

export default function TrueCostCard({
  rent,
  onRent,
  floor,
  risk,
}: {
  rent: number | null;
  onRent: (r: number | null) => void;
  floor: Floor | null;
  risk: RiskResult;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const cost = trueCost(rent, floor, risk);
  const v = insuranceVerdict(rent, floor, risk);
  return (
    <Section
      id="insurance"
      title="Insurance"
      source={
        cost.kind === "estimate" && (
          <>
            A rough estimate, not a quote. Real NFIP premiums are priced per building and depend on the coverage and
            deductible you choose.
          </>
        )
      }
    >
      <Verdict tone={v.tone}>{v.headline}</Verdict>
      <p className="mt-2 max-w-prose text-ink-2">
        Renters insurance doesn&apos;t cover flood damage. Flood insurance for your belongings is a separate policy,
        mostly sold through FEMA&apos;s National Flood Insurance Program (NFIP).
      </p>
      {cost.kind === "uninsurable" ? (
        <p className="mt-3 max-w-prose text-ink-2">
          NFIP policies usually exclude belongings kept in a basement or cellar, so most of what you own here could not
          be insured against a flood. That is why we don&apos;t show a price for this unit.
        </p>
      ) : (
        <>
          <dl className="mt-4 max-w-prose divide-y divide-rule border-y border-rule">
            {rent !== null && (
              <div className="flex items-baseline justify-between gap-4 py-3">
                <dt>Rent</dt>
                <dd className="tnum whitespace-nowrap">{money(rent)} a month</dd>
              </div>
            )}
            <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 py-3">
              <dt className="font-bold">
                {rent !== null && <span aria-hidden="true">+ </span>}Flood insurance,{" "}
                <span className="whitespace-nowrap">
                  estimated
                  <InfoToggle open={open} onToggle={() => setOpen((o) => !o)} controls={panelId} />
                </span>
              </dt>
              <dd className="tnum whitespace-nowrap text-right font-bold">{money(cost.monthlyAdd)} a month</dd>
              <dd className="col-span-2 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-2">
                <span className="tnum">{money(cost.premiumAnnual)} a year</span>
                <span aria-hidden="true">·</span>
                <span className={`rounded-sm px-1.5 py-0.5 text-sm font-bold ${LEVEL_TAG[cost.level]}`}>
                  {LEVEL_LABEL[cost.level]} flood risk
                </span>
              </dd>
              <HowWeEstimate id={panelId} open={open} risk={risk} level={cost.level} />
            </div>
            {cost.total !== null && (
              <div className="flex items-baseline justify-between gap-4 py-3">
                <dt className="font-bold">Rent with flood insurance</dt>
                <dd className="tnum whitespace-nowrap text-lg font-bold">{money(cost.total)} a month</dd>
              </div>
            )}
          </dl>
          <RentInput rent={rent} onRent={onRent} />
          <p className="mt-4">
            <a href="https://www.floodsmart.gov" target="_blank" rel="noopener noreferrer" className={LINK}>
              Get a real quote at FloodSmart.gov
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        </>
      )}
    </Section>
  );
}
