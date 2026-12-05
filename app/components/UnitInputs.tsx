"use client";

import type { Floor } from "../lib/risk";

type Props = {
  floor: Floor | null;
  onFloor: (f: Floor | null) => void;
  rent: number | null;
  onRent: (r: number | null) => void;
};

const FLOORS: { value: Floor; label: string }[] = [
  { value: "basement", label: "Basement" },
  { value: "cellar", label: "Cellar" },
  { value: "ground", label: "Ground floor" },
  { value: "upper", label: "Upper floor" },
];

const INPUT =
  "w-full rounded-lg border border-slate-500 bg-white px-3.5 py-2.5 text-base text-slate-900 shadow-sm placeholder:text-slate-500 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600/40";

export default function UnitInputs({ floor, onFloor, rent, onRent }: Props) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor="unit-floor" className="mb-1.5 block text-sm font-medium text-slate-700">
          Unit floor
        </label>
        <select
          id="unit-floor"
          value={floor ?? ""}
          onChange={(e) => onFloor(e.target.value === "" ? null : (e.target.value as Floor))}
          className={INPUT}
        >
          <option value="">Choose…</option>
          {FLOORS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="unit-rent" className="mb-1.5 block text-sm font-medium text-slate-700">
          Monthly rent ($)
        </label>
        <input
          id="unit-rent"
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          placeholder="e.g. 2400"
          value={rent ?? ""}
          onChange={(e) => {
            const v = e.target.value;
            const n = Number(v);
            onRent(v === "" || !Number.isFinite(n) || n < 0 ? null : n);
          }}
          className={INPUT}
        />
      </div>
    </div>
  );
}
