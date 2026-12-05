import type { Floor, RiskResult } from "../lib/risk";
import { basementFlag } from "../lib/rules";

export default function BasementBanner({ floor, risk }: { floor: Floor | null; risk: RiskResult | null }) {
  if (!basementFlag(floor, risk)) return null;
  return (
    <section role="alert" aria-label="Basement flood warning" className="rounded-xl bg-red-700 p-5 text-white shadow-sm">
      <p className="text-base font-semibold leading-relaxed">
        Approximate: this basement sits in a flood area the city&apos;s basement legalization program excludes (Local Law
        126; rule proposed Dec 3, 2026). It may not qualify under the proposed rule. Check for 2 exits; report unsafe
        conditions to 311/DOB.
      </p>
      <p className="mt-3 border-t border-red-500 pt-2 text-xs leading-relaxed text-red-50">
        Source: NYC Local Law 126 of 2024; DOB proposed rule (Dec 3, 2026); city stormwater flood map (stand-in for
        DEP&apos;s 10-year rainfall area).
      </p>
    </section>
  );
}
