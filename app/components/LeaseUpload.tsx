"use client";

import { useEffect, useId, useState } from "react";

type Props = { onFile(file: File): void; disabled?: boolean };

// A real file input, visually hidden, with its label drawn as the button. Keyboard focus lands on the
// input and is shown on the label (see .file-trigger in globals.css).
export default function LeaseUpload({ onFile, disabled }: Props) {
  const id = useId();
  const hintId = `${id}-hint`;
  const [chosen, setChosen] = useState<{ name: string; url: string } | null>(null);

  // Free the preview's object URL when it's replaced or the control goes away.
  useEffect(() => () => {
    if (chosen) URL.revokeObjectURL(chosen.url);
  }, [chosen]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        {chosen && (
          // eslint-disable-next-line @next/next/no-img-element -- a local object URL; next/image can't optimize it
          <img
            src={chosen.url}
            alt=""
            className="h-16 w-12 rounded-sm border border-rule object-cover"
          />
        )}
        <input
          id={id}
          type="file"
          accept="image/*"
          capture="environment"
          disabled={disabled}
          aria-describedby={hintId}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            if (file) {
              setChosen({ name: file.name, url: URL.createObjectURL(file) });
              onFile(file);
            }
            e.currentTarget.value = "";
          }}
          className="file-input sr-only"
        />
        <label
          htmlFor={id}
          className={`file-trigger inline-flex cursor-pointer items-center gap-2 rounded-md border-2 border-ink bg-white px-4 py-2.5 font-bold text-ink hover:bg-concrete ${
            disabled ? "pointer-events-none opacity-60" : ""
          }`}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true" className="h-5 w-5">
            <path
              d="M3 6.5h3l1.5-2h5L14 6.5h3v9H3v-9Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle cx="10" cy="10.8" r="2.8" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          {chosen ? "Retake photo" : "Photograph the lease page"}
        </label>
        {chosen && <span className="min-w-0 truncate text-sm text-ink-3">{chosen.name}</span>}
      </div>
      <p id={hintId} className="mt-2 max-w-prose text-sm text-ink-3">
        Use the page about flooding (sometimes called a flood disclosure rider), flat and in good light. The photo is
        sent to an AI service to read the text. FloodLease doesn&apos;t save it.
      </p>
    </div>
  );
}
