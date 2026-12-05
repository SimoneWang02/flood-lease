"use client";

import { useId } from "react";

export default function LeaseUpload({ onFile, disabled }: { onFile(file: File): void; disabled?: boolean }) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-slate-700">
        Lease photo (optional)
      </label>
      <p id={hintId} className="mt-0.5 text-xs text-slate-600">
        A photo of the page with the flood disclosure rider. Processed in memory, not stored.
      </p>
      <input
        id={id}
        type="file"
        accept="image/*"
        capture="environment"
        disabled={disabled}
        aria-describedby={hintId}
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          if (file) onFile(file);
          e.currentTarget.value = "";
        }}
        className="mt-2 block w-full text-sm text-slate-700 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-slate-900 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-white hover:file:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
      />
    </div>
  );
}
