import type { Floor, RiskResult } from "../lib/risk";
import { trueCost } from "../lib/rules";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const fmt = (n: number) => usd.format(Math.round(n));

export default function TrueCostCard({
  rent,
  floor,
  risk,
}: {
  rent: number | null;
  floor: Floor | null;
  risk: RiskResult | null;
}) {
  if (!risk) return null;
  const cost = trueCost(rent, floor, risk);
  return (
    <section aria-labelledby="truecost-heading" className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h3 id="truecost-heading" className="text-sm font-semibold text-slate-600">
        True monthly cost
      </h3>
      {cost.kind === "uninsurable" ? (
        <>
          <p className="mt-2">
            <span className="inline-flex rounded-md bg-red-700 px-2 py-1 text-sm font-semibold text-white">
              Contents largely uninsurable (NFIP usually excludes basement belongings)
            </span>
          </p>
          {rent !== null && <p className="mt-2 text-base text-slate-700">Rent: {fmt(rent)}/mo</p>}
        </>
      ) : (
        <>
          {cost.total === null ? (
            <p className="mt-1 text-base text-slate-700">Enter your monthly rent to see the true cost</p>
          ) : (
            <>
              <p className="mt-1 text-xl font-bold text-slate-900">{fmt(cost.total)}/mo</p>
              <p className="mt-1 text-sm text-slate-700">
                {fmt(rent ?? 0)} rent + about {fmt(cost.monthlyAdd)} flood insurance
              </p>
            </>
          )}
          <p className="mt-2 text-sm text-slate-700">Flood risk level: {cost.level}</p>
          <p className="mt-1 text-sm">
            <a
              href="https://www.floodsmart.gov"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-slate-900 underline underline-offset-2 hover:text-slate-700"
            >
              Estimate: get a real quote at FloodSmart
            </a>
          </p>
        </>
      )}
      <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
        Estimate: NFIP contents-only policies start around $100/yr; × 1 / 2 / 4 for low / moderate / high risk. Real
        premiums are priced per property.
      </p>
    </section>
  );
}
