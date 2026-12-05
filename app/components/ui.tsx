// Small shared pieces: the result section frame, status marks, and button styles.
import type { ReactNode } from "react";

export type Tone = "alarm" | "caution" | "clear" | "neutral";

// Text color for each tone, chosen for at least 4.5:1 on white and on its tint.
export const TONE_TEXT: Record<Tone, string> = {
  alarm: "text-alarm",
  caution: "text-caution",
  clear: "text-clear",
  neutral: "text-ink-2",
};

// A shape per tone, so status never depends on color alone: a filled circle with a bar (stop),
// a triangle (caution), a check (clear), a dash (nothing to report).
export function StatusMark({ tone, className = "" }: { tone: Tone; className?: string }) {
  const common = `inline-block h-5 w-5 shrink-0 ${className}`;
  if (tone === "alarm") {
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true" className={common}>
        <circle cx="10" cy="10" r="9" fill="var(--color-alarm)" />
        <rect x="9" y="4.5" width="2" height="7" rx="1" fill="#fff" />
        <circle cx="10" cy="14.5" r="1.25" fill="#fff" />
      </svg>
    );
  }
  if (tone === "caution") {
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true" className={common}>
        <path d="M10 1.8 19 18H1L10 1.8Z" fill="var(--color-caution-fill)" stroke="var(--color-caution)" strokeWidth="1.2" strokeLinejoin="round" />
        <rect x="9.1" y="7" width="1.8" height="5.5" rx="0.9" fill="var(--color-ink)" />
        <circle cx="10" cy="15" r="1.1" fill="var(--color-ink)" />
      </svg>
    );
  }
  if (tone === "clear") {
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true" className={common}>
        <circle cx="10" cy="10" r="9" fill="var(--color-clear)" />
        <path d="m5.8 10.3 2.8 2.8 5.6-6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={common}>
      <circle cx="10" cy="10" r="8.25" fill="none" stroke="var(--color-ink-3)" strokeWidth="1.5" />
      <rect x="5.5" y="9.1" width="9" height="1.8" rx="0.9" fill="var(--color-ink-3)" />
    </svg>
  );
}

export function Section({
  id,
  title,
  children,
  source,
}: {
  id: string;
  title: string;
  children: ReactNode;
  source?: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-20 border-t-2 border-ink pt-5">
      <h2 id={`${id}-heading`} className="font-display text-2xl font-extrabold tracking-tight text-ink">
        {title}
      </h2>
      <div className="mt-3">{children}</div>
      {source && <p className="mt-5 max-w-prose text-sm leading-relaxed text-ink-3">{source}</p>}
    </section>
  );
}

// The one-sentence answer that opens a section.
export function Verdict({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <p className={`flex items-start gap-2.5 text-xl font-bold leading-snug ${TONE_TEXT[tone]}`}>
      <StatusMark tone={tone} className="mt-1" />
      <span>{children}</span>
    </p>
  );
}

export const BTN_PRIMARY =
  "inline-flex items-center justify-center rounded-md bg-ink px-5 py-3 font-bold text-white hover:bg-ink-2 aria-disabled:cursor-wait aria-disabled:opacity-70";
export const BTN_SECONDARY =
  "inline-flex items-center justify-center rounded-md border-2 border-ink bg-white px-4 py-2.5 font-bold text-ink hover:bg-concrete";
export const LINK = "font-bold text-ink underline decoration-2 underline-offset-[3px] hover:decoration-ink-3";
