"use client";

import { useState, type FormEvent } from "react";

type Output = { status: number; source: string | null; body: unknown };

export default function Home() {
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState<Output | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setOutput(null);
    try {
      const res = await fetch("/api/risk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address }),
      });
      setOutput({
        status: res.status,
        source: res.headers.get("X-FloodLease-Source"),
        body: await res.json(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl p-6">
      <h1 className="mb-4 text-2xl font-semibold">FloodLease</h1>
      <form onSubmit={onSubmit} className="flex gap-2">
        <label htmlFor="address" className="sr-only">
          NYC address
        </label>
        <input
          id="address"
          name="address"
          type="text"
          required
          maxLength={200}
          autoComplete="street-address"
          placeholder="NYC address, e.g. 120 Broadway, Manhattan"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="flex-1 rounded border border-gray-400 px-3 py-2"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-60"
        >
          {loading ? "Checking…" : "Check risk"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 text-red-700">
          Request failed: {error}
        </p>
      )}

      {output && (
        <section className="mt-4" aria-live="polite">
          <p className="mb-2 text-sm text-gray-600">
            HTTP {output.status}
            {output.source && ` · source: ${output.source}`}
          </p>
          <pre className="overflow-x-auto rounded bg-gray-100 p-4 text-sm text-gray-900">
            {JSON.stringify(output.body, null, 2)}
          </pre>
        </section>
      )}
    </main>
  );
}
