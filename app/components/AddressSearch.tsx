"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { prettyLabel } from "../lib/risk";

const AUTOCOMPLETE_URL = "https://geosearch.planninglabs.nyc/v2/autocomplete";
const MIN_CHARS = 3;
const DEBOUNCE_MS = 250;

type Suggestion = { id: string; label: string };

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (address: string) => void;
  loading: boolean;
  // Id of the error message for the current search, if it failed.
  errorId?: string;
};

export default function AddressSearch({ value, onChange, onSubmit, loading, errorId }: Props) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // Only fetch suggestions for text the user is typing, not text set by a pick or a map click.
  const typed = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  useEffect(() => {
    const q = value.trim();
    if (!typed.current || q.length < MIN_CHARS || document.activeElement !== inputRef.current) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`${AUTOCOMPLETE_URL}?${new URLSearchParams({ text: q })}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as {
          features?: { properties?: { gid?: string; label?: string } }[];
        };
        const next = (data.features ?? [])
          .map((f, i) => ({ id: f.properties?.gid ?? String(i), label: f.properties?.label ?? "" }))
          .filter((s) => s.label)
          .slice(0, 6);
        setSuggestions(next);
        setActive(-1);
        setOpen(document.activeElement === inputRef.current);
      } catch {
        // Aborted or offline: the user can still submit the typed text.
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const visible = open && suggestions.length > 0 && value.trim().length >= MIN_CHARS;

  function choose(s: Suggestion) {
    typed.current = false;
    onChange(prettyLabel(s.label));
    setOpen(false);
    if (!loading) onSubmit(s.label);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && suggestions.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % suggestions.length);
    } else if (e.key === "ArrowUp" && visible) {
      e.preventDefault();
      setActive((a) => (a <= 0 ? suggestions.length - 1 : a - 1));
    } else if (e.key === "Enter" && visible && active >= 0) {
      e.preventDefault();
      choose(suggestions[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    typed.current = false;
    setOpen(false);
    const address = value.trim();
    if (address && !loading) onSubmit(address);
  }

  return (
    <form onSubmit={submit} className="w-full" role="search">
      <label htmlFor="address" className="mb-1.5 block text-sm font-medium text-slate-700">
        NYC address
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <input
            ref={inputRef}
            id="address"
            name="address"
            type="text"
            required
            maxLength={200}
            autoComplete="off"
            spellCheck={false}
            placeholder="e.g. 120 Broadway, Manhattan"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={visible}
            aria-controls={listId}
            aria-activedescendant={visible && active >= 0 ? `${listId}-${active}` : undefined}
            aria-invalid={errorId ? true : undefined}
            aria-describedby={errorId}
            value={value}
            onChange={(e) => {
              typed.current = true;
              onChange(e.target.value);
            }}
            onKeyDown={onKeyDown}
            onBlur={() => setOpen(false)}
            onFocus={() => typed.current && suggestions.length > 0 && setOpen(true)}
            className="w-full rounded-lg border border-slate-500 bg-white px-3.5 py-2.5 text-base text-slate-900 shadow-sm placeholder:text-slate-500 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
          />
          <ul
            id={listId}
            role="listbox"
            aria-label="Address suggestions"
            hidden={!visible}
            className="absolute z-[1100] mt-1 max-h-72 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
          >
            {suggestions.map((s, i) => (
              <li
                key={s.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                // Keep focus in the input so the click registers before blur closes the list.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(s)}
                onMouseEnter={() => setActive(i)}
                className={`cursor-pointer px-3.5 py-2 text-sm text-slate-800 ${
                  i === active ? "bg-blue-50 text-blue-900" : ""
                }`}
              >
                {prettyLabel(s.label)}
              </li>
            ))}
          </ul>
          <p role="status" className="sr-only">
            {visible ? `${suggestions.length} suggestions. Use the up and down arrows to choose.` : ""}
          </p>
        </div>
        <button
          type="submit"
          aria-disabled={loading}
          className="rounded-lg bg-blue-700 px-5 py-2.5 font-medium text-white shadow-sm hover:bg-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 aria-disabled:cursor-wait aria-disabled:opacity-70"
        >
          {loading ? "Checking…" : "Check risk"}
        </button>
      </div>
    </form>
  );
}
