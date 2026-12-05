import type { Floor, RiskResult } from "../lib/risk";
import { basementFlag } from "../lib/rules";

export const NOTIFY_NYC_URL = "https://a858-nycnotify.nyc.gov/notifynyc/";

export default function BasementBanner({ floor, risk }: { floor: Floor | null; risk: RiskResult | null }) {
  if (!basementFlag(floor, risk)) return null;
  return (
    <section aria-labelledby="basement-heading" className="rounded-md border-2 border-alarm bg-alarm-tint p-5">
      <h2 id="basement-heading" className="font-display text-2xl font-extrabold leading-tight text-alarm">
        This {floor} may not qualify for the city&apos;s legalization program
      </h2>
      <p className="mt-2 max-w-prose text-ink">
        The city&apos;s proposed path to legalize basement apartments excludes units in flood areas like this
        one. Until then, protect yourself:
      </p>
      <ul className="mt-3 max-w-prose list-disc space-y-1 pl-5 text-ink marker:text-alarm">
        <li>Make sure there are two ways out of the unit, and that nothing blocks them.</li>
        <li>
          Get flood warnings on your phone from{" "}
          <a href={NOTIFY_NYC_URL} target="_blank" rel="noopener noreferrer" className="font-bold underline decoration-2 underline-offset-[3px]">
            Notify NYC
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          .
        </li>
        <li>Report unsafe conditions to 311.</li>
      </ul>
      <p className="mt-4 max-w-prose text-sm leading-relaxed text-ink-2">
        Source: DOB proposed rule (Dec 3, 2026) and Local Law 126 of 2024. Approximate: we use the stormwater flood map in place of the
        city&apos;s official 10-year rainfall flood area, which isn&apos;t published as open data.
      </p>
    </section>
  );
}
