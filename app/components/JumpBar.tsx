"use client";

// A strip of links to the result sections, pinned to the top of the text pane. Each link carries its
// section's verdict mark, so the strip doubles as the answer at a glance; the section in view is marked.
import { useEffect, useRef, useState } from "react";
import type { LeaseAudit } from "../lib/lease";
import type { Floor, RiskResult } from "../lib/risk";
import { verdictRows } from "../lib/verdicts";
import { StatusMark, type Tone } from "./ui";

type Chip = { id: string; label: string; tone: Tone | null };

export default function JumpBar({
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
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  const chip = (id: string): Chip => ({ id, label: byId[id].short, tone: byId[id].tone });
  // Page order, which differs from the summary's order: the landlord letter sits after the lease.
  const chips: Chip[] = [
    { id: "summary", label: "Summary", tone: null },
    chip("rain"),
    chip("lease"),
    { id: "ask", label: "Ask landlord", tone: null },
    chip("pipe"),
    chip("sea"),
    chip("insurance"),
  ];

  const [active, setActive] = useState("summary");
  const list = useRef<HTMLUListElement>(null);
  const ids = chips.map((c) => c.id).join(" ");

  // Mark the section crossing a band a third of the way down the screen.
  useEffect(() => {
    const sections = ids
      .split(" ")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [ids]);

  // Keep the marked link visible when the strip is wider than the screen.
  useEffect(() => {
    const link = list.current?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    const strip = list.current;
    if (!link || !strip) return;
    const left = link.offsetLeft - strip.offsetLeft;
    if (left < strip.scrollLeft || left + link.offsetWidth > strip.scrollLeft + strip.clientWidth) {
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      strip.scrollTo({ left: Math.max(0, left - 16), behavior: smooth ? "smooth" : "auto" });
    }
  }, [active]);

  return (
    <nav
      aria-label="Jump to a section"
      className="sticky top-0 z-[1100] -mx-5 mt-12 border-b border-rule bg-white/95 backdrop-blur-sm sm:-mx-8 lg:-mx-10 print:hidden"
    >
      <ul ref={list} className="no-scrollbar flex gap-2 overflow-x-auto px-5 py-2.5 sm:px-8 lg:px-10">
        {chips.map((c) => {
          const current = c.id === active;
          return (
            <li key={c.id} className="shrink-0">
              <a
                href={`#${c.id}`}
                data-id={c.id}
                aria-current={current ? "location" : undefined}
                onClick={() => setActive(c.id)}
                className={`flex items-center gap-1.5 rounded-md border-2 px-2.5 py-1 text-sm font-bold whitespace-nowrap ${
                  current ? "border-ink bg-ink text-white" : "border-ink-3 bg-white text-ink hover:border-ink"
                }`}
              >
                {c.tone && (
                  <span className={current ? "grid place-items-center rounded-full bg-white" : "grid place-items-center"}>
                    <StatusMark tone={c.tone} className="h-4! w-4!" />
                  </span>
                )}
                {c.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
