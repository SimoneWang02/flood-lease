"use client";

import { useEffect, useId, useState } from "react";
import { FLOOD_COLORS, type Floor } from "../lib/risk";
import { isBasement } from "../lib/rules";
import { rainVerdict } from "../lib/verdicts";
import { StatusMark, TONE_TEXT, type Tone } from "./ui";

/*
  A New York rowhouse drawn in section: cornice, windows, a stoop up to the front door, and an
  areaway (the sunken well in front of a basement window). Each floor is the label of a real radio
  button laid over the drawing, so the drawing is the floor picker. NYC's code draws the line we draw:
  a basement has less than half its height below the curb, a cellar half or more.

  When a result arrives, street water from the city's heavy-rain model rises against the building.
  If the chosen unit is below the street, the water line runs through the building and the part of
  the unit lower than the water outside is shaded.
*/

// Drawing coordinates (SVG viewBox units). Labels are placed in % of these, so all of it scales together.
const VW = 400;
const VH = 330;
const X0 = 112; // left wall
const X1 = 328; // right wall
const STREET = 204;
const ROWS: Record<Floor, [number, number]> = {
  upper: [24, 92],
  ground: [92, 160],
  basement: [160, 232], // 44 above the street, 28 below: less than half below
  cellar: [232, 296],
};
const ORDER: Floor[] = ["upper", "ground", "basement", "cellar"];
const NAMES: Record<Floor, { name: string; note?: string }> = {
  upper: { name: "Upper floor" },
  ground: { name: "Ground floor" },
  basement: { name: "Basement", note: "partly underground" },
  cellar: { name: "Cellar", note: "half or more below" },
};
// Areaway well on the right, in front of the basement window.
const AREA = { x0: X1 + 4, x1: X1 + 34, bottom: STREET + 26 };
// Drawn water depth. A storey is drawn about 68 units for about 10 ft, so 1 ft is about 7.
const DEPTH: Record<number, number> = { 1: 6, 2: 14 };
const CREST = 4;
const DEPTH_WORDS: Record<number, string> = { 1: "4 inches to 1 foot deep", 2: "1 foot deep or more" };

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

function reading(category: number | null, floor: Floor | null): { tone: Tone; title?: string; text: string } {
  if (category === null) {
    return { tone: "clear", text: "The city's heavy-rain model shows no street flooding within about 100 feet." };
  }
  const deep = category === 2;
  if (floor === null) {
    return {
      tone: rainVerdict(category, null).tone,
      text: `Heavy rain brings ${deep ? "deep" : "shallow"} water to the street here. Choose the floor to see where the unit sits.`,
    };
  }
  if (isBasement(floor)) {
    return {
      tone: deep ? "alarm" : "caution",
      title: `This ${floor} sits below ${deep ? "deep" : "shallow"} street flooding`,
      text: "In heavy rain, water on the street is higher than part of this unit. In the remnants of Hurricane Ida in 2021, 11 of the 13 people who died in New York City were in basement apartments.",
    };
  }
  if (floor === "ground") {
    return {
      tone: deep ? "caution" : "neutral",
      text: deep
        ? "This floor is above the street, but deep water outside can block the way in and out."
        : "This floor is above the street. Expect shallow water outside in heavy rain.",
    };
  }
  return { tone: "neutral", text: "This floor is well above the water, but the street and the floors below it can flood." };
}

function Window({ x, y, h = 26 }: { x: number; y: number; h?: number }) {
  return (
    <g>
      <rect x={x - 4} y={y} width={8} height={h} fill="#fff" stroke="var(--color-ink)" strokeWidth={1.5} />
      <line x1={x} y1={y} x2={x} y2={y + h} stroke="var(--color-ink)" strokeWidth={1} />
    </g>
  );
}

// The wave strip: one period is 40 units; it is drawn wider than the drawing so it can slide.
function wavePath(top: number): string {
  let d = `M -40 ${top + CREST}`;
  for (let x = -40; x < VW + 40; x += 40) {
    d += ` Q ${x + 10} ${top} ${x + 20} ${top + CREST} T ${x + 40} ${top + CREST}`;
  }
  return `${d} V ${VH} H -40 Z`;
}

export default function UnitCutaway({
  floor,
  onFloor,
  category,
  hasResult,
}: {
  floor: Floor | null;
  onFloor: (f: Floor | null) => void;
  category: number | null;
  hasResult: boolean;
}) {
  const name = useId();
  // The stacked list shown under large text is its own radio group, so the two never fight.
  const listName = useId();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const readingId = `${uid}-reading`;

  // Start dry, then let the water rise once the drawing is on screen.
  const [risen, setRisen] = useState(false);
  const wet = hasResult && category !== null;
  useEffect(() => {
    if (!wet) return;
    const t = window.setTimeout(() => setRisen(true), 150);
    return () => {
      window.clearTimeout(t);
      setRisen(false);
    };
  }, [wet, category]);

  const depth = wet ? DEPTH[category] ?? 0 : 0;
  const surface = STREET - depth;
  const color = category === 2 ? FLOOD_COLORS.deep : FLOOD_COLORS.nuisance;
  const below = floor !== null && isBasement(floor) && wet;
  const shade = below && floor ? { top: Math.max(surface, ROWS[floor][0]), bottom: ROWS[floor][1] } : null;
  const r = hasResult ? reading(category, floor) : null;

  // The stoop: six steps from the sidewalk up to the door, ending at a landing by the wall.
  const steps = 6;
  const run = (X0 - 8 - 30) / steps;
  const rise = (STREET - ROWS.ground[1]) / steps;
  let stoop = `M 30 ${STREET}`;
  for (let i = 0; i < steps; i++) stoop += ` V ${STREET - rise * (i + 1)} H ${30 + run * (i + 1)}`;
  stoop += ` H ${X0} V ${STREET} Z`;

  return (
    <fieldset aria-describedby={r ? readingId : undefined}>
      <legend className="font-display text-xl font-extrabold">Which floor is the apartment on?</legend>
      {/* A size container in rem: when someone enlarges text, the labels on the drawing no longer fit, so
          they give way to a stacked list of the same choices under it (see the @max-[16rem] variants). */}
      <div className="@container">
        <p className="mt-1 text-ink-2">
          <span className="@max-[16rem]:hidden">Choose it in the drawing.</span>
          <span className="hidden @max-[16rem]:inline">Choose it from the list under the drawing.</span> Basements and
          cellars face the most danger in heavy rain.
        </p>
        <div className="relative mx-auto mt-4 w-full max-w-[30rem]" style={{ aspectRatio: `${VW} / ${VH}` }}>
          <svg viewBox={`0 0 ${VW} ${VH}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
            <defs>
              <pattern id={`${uid}-hatch`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="8" height="8" fill="var(--color-concrete)" />
                <line x1="0" y1="0" x2="0" y2="8" stroke="var(--color-concrete-2)" strokeWidth="3" />
              </pattern>
              <pattern id={`${uid}-wet`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
                <rect width="7" height="7" fill={FLOOD_COLORS.nuisance} fillOpacity="0.5" />
                <line x1="0" y1="0" x2="0" y2="7" stroke={FLOOD_COLORS.deep} strokeWidth="2" strokeOpacity="0.55" />
              </pattern>
              <clipPath id={`${uid}-outside`}>
                <rect x="0" y="0" width={X0} height={VH} />
                <rect x={X1} y="0" width={VW - X1} height={VH} />
              </clipPath>
            </defs>

            <rect x={X0} y={ROWS.upper[0]} width={X1 - X0} height={ROWS.cellar[1] - ROWS.upper[0]} fill="#fff" />

            {shade && (
              <rect
                x={X0}
                y={shade.top}
                width={X1 - X0}
                height={shade.bottom - shade.top}
                fill={`url(#${uid}-wet)`}
                className={`transition-opacity delay-700 duration-500 ${risen ? "opacity-100" : "opacity-0"}`}
              />
            )}

            {wet && (
              <g clipPath={`url(#${uid}-outside)`}>
                <g
                  className="transition-transform duration-[900ms] ease-out"
                  style={{ transform: `translateY(${risen ? 0 : depth + CREST + 2}px)` }}
                >
                  <path d={wavePath(surface - CREST)} fill={color} className="wave-flow" />
                </g>
              </g>
            )}

            <path
              d={`M 0 ${STREET} H ${X0} V ${VH} H 0 Z M ${X1} ${STREET} H ${AREA.x0} V ${AREA.bottom} H ${AREA.x1} V ${STREET} H ${VW} V ${VH} H ${X1} Z`}
              fill={`url(#${uid}-hatch)`}
            />
            <path
              d={`M 0 ${STREET} H ${X0} M ${X1} ${STREET} H ${AREA.x0} V ${AREA.bottom} H ${AREA.x1} V ${STREET} H ${VW}`}
              fill="none"
              stroke="var(--color-ink)"
              strokeWidth="3"
            />
            <path
              d={`M ${AREA.x0} ${STREET - 16} H ${AREA.x1 + 2} M ${AREA.x0 + 2} ${STREET - 16} V ${STREET} M ${AREA.x0 + 15} ${STREET - 16} V ${STREET} M ${AREA.x1} ${STREET - 16} V ${STREET}`}
              stroke="var(--color-ink)"
              strokeWidth="1.5"
            />

            {/* Ground under the building, so it sits in the earth rather than floating. */}
            <rect x={X0} y={ROWS.cellar[1]} width={X1 - X0} height={VH - ROWS.cellar[1]} fill={`url(#${uid}-hatch)`} />
            <path d={stoop} fill="var(--color-concrete-2)" stroke="var(--color-ink)" strokeWidth="2" strokeLinejoin="round" />
            <path
              d={`M 34 ${STREET - 22} L ${X0 - 10} ${ROWS.ground[1] - 22} H ${X0}`}
              fill="none"
              stroke="var(--color-ink)"
              strokeWidth="1.5"
            />

            <rect
              x={X0}
              y={ROWS.upper[0]}
              width={X1 - X0}
              height={ROWS.cellar[1] - ROWS.upper[0]}
              fill="none"
              stroke="var(--color-ink)"
              strokeWidth="3"
            />
            {ORDER.slice(1).map((f) => (
              <line key={f} x1={X0} x2={X1} y1={ROWS[f][0]} y2={ROWS[f][0]} stroke="var(--color-ink)" strokeWidth="2" />
            ))}
            <rect x={X0 - 9} y={12} width={X1 - X0 + 18} height={12} fill="var(--color-ink)" />

            <Window x={X0} y={40} />
            <Window x={X1} y={40} />
            <Window x={X1} y={108} />
            <rect x={X0 - 4} y={ROWS.ground[1] - 46} width={8} height={46} fill="#fff" stroke="var(--color-ink)" strokeWidth={1.5} />
            <Window x={X1} y={STREET - 20} h={36} />

            {floor && (
              <rect
                x={X0 + 4}
                y={ROWS[floor][0] + 4}
                width={X1 - X0 - 8}
                height={ROWS[floor][1] - ROWS[floor][0] - 8}
                fill="none"
                stroke="var(--color-ink)"
                strokeWidth="3.5"
              />
            )}

            {below && (
              <line
                x1={X0}
                x2={X1}
                y1={surface}
                y2={surface}
                stroke={FLOOD_COLORS.deep}
                strokeWidth="2.5"
                strokeDasharray="7 5"
                className={`transition-opacity delay-700 duration-500 ${risen ? "opacity-100" : "opacity-0"}`}
              />
            )}
          </svg>

          {ORDER.map((f) => {
            const [top, bottom] = ROWS[f];
            const selected = floor === f;
            return (
              <label
                key={f}
                className={`floor-row absolute flex cursor-pointer flex-col justify-center px-[4%] leading-tight @max-[16rem]:hidden ${
                  selected ? "" : "hover:bg-concrete/70"
                }`}
                style={{
                  left: pct(X0 + 2, VW),
                  width: pct(X1 - X0 - 4, VW),
                  top: pct(top + 1, VH),
                  height: pct(bottom - top - 2, VH),
                }}
              >
                <input type="radio" name={name} value={f} checked={selected} onChange={() => onFloor(f)} className="sr-only" />
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="-mx-1 rounded-sm bg-white/90 px-1 font-bold">{NAMES[f].name}</span>
                  {selected && (
                    <span className="whitespace-nowrap rounded-sm bg-ink px-1.5 py-px text-xs font-bold text-white">Your unit</span>
                  )}
                </span>
                {/* Once the water line runs through the chosen unit, the note would only cover it. */}
                {NAMES[f].note && !(selected && below) && (
                  <span
                    className={`-mx-1 self-start rounded-sm bg-white/90 px-1 text-sm text-ink-2 max-[380px]:text-xs ${
                      selected ? "@max-[20rem]:hidden" : ""
                    }`}
                  >
                    {NAMES[f].note}
                  </span>
                )}
              </label>
            );
          })}

        </div>

        {wet && (
          <p className="mx-auto mt-2 flex max-w-[30rem] items-start gap-2.5 text-ink">
            <span aria-hidden="true" className="mt-[0.3em] h-3.5 w-5 shrink-0 rounded-[2px]" style={{ background: color }} />
            <span>
              Street water in heavy rain: <strong>{DEPTH_WORDS[category]}</strong>
            </span>
          </p>
        )}

        {/* Large text: the same choices as a stacked list. */}
        <div className="mt-3 hidden space-y-2 @max-[16rem]:block">
          {[...ORDER, null].map((f) => {
            const selected = floor === f;
            return (
              <label
                key={f ?? "unsure"}
                className={`flex cursor-pointer items-start gap-3 rounded-md border-2 px-3 py-2 has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                  selected ? "border-ink bg-concrete" : "border-ink-3"
                }`}
              >
                <input
                  type="radio"
                  name={listName}
                  value={f ?? ""}
                  checked={selected}
                  onChange={() => onFloor(f)}
                  className="mt-1.5 h-4 w-4 shrink-0 accent-[var(--color-ink)]"
                />
                <span>
                  <span className="font-bold">{f ? NAMES[f].name : "Not sure"}</span>
                  {f && NAMES[f].note && <span className="block text-ink-2">{NAMES[f].note}</span>}
                </span>
              </label>
            );
          })}
        </div>

        <label
          className={`mt-3 inline-flex cursor-pointer items-center rounded-md border-2 px-3 py-1.5 font-bold @max-[16rem]:hidden ${
            floor === null ? "border-ink bg-ink text-white" : "border-ink-3 text-ink-2 hover:border-ink hover:text-ink"
          } has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink`}
        >
          <input type="radio" name={name} value="" checked={floor === null} onChange={() => onFloor(null)} className="sr-only" />
          Not sure
        </label>
      </div>

      <div id={readingId} aria-live="polite" className="mt-4 max-w-prose">
        {r ? (
          r.title ? (
            <div className={`rounded-md border-2 p-4 ${r.tone === "alarm" ? "border-alarm bg-alarm-tint" : "border-caution-fill bg-caution-tint"}`}>
              <h3 className={`flex items-start gap-2.5 font-display text-xl font-extrabold leading-snug ${TONE_TEXT[r.tone]}`}>
                <StatusMark tone={r.tone} className="mt-0.5" />
                <span>{r.title}</span>
              </h3>
              <p className="mt-2 text-ink">{r.text}</p>
            </div>
          ) : (
            <p className={`flex items-start gap-2.5 text-lg font-bold leading-snug ${TONE_TEXT[r.tone]}`}>
              <StatusMark tone={r.tone} className="mt-1" />
              <span>{r.text}</span>
            </p>
          )
        ) : (
          <p className="text-ink-3">
            In the remnants of Hurricane Ida in 2021, 11 of the 13 people who died in New York City were in basement
            apartments.
          </p>
        )}
      </div>
    </fieldset>
  );
}
