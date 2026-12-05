"use client";

import { useCallback, useRef, useState } from "react";
import { downscaleImage } from "./image";
import type { LeaseAudit } from "./lease";

export function useLeaseAudit() {
  const [audit, setAudit] = useState<LeaseAudit | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const requestId = useRef(0);
  const controller = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    requestId.current++;
    controller.current?.abort();
    controller.current = null;
    setAudit(null);
    setLoading(false);
    setError(null);
    setSource(null);
  }, []);

  const upload = useCallback(async (file: File) => {
    const id = ++requestId.current;
    controller.current?.abort();
    const ac = new AbortController();
    controller.current = ac;
    setAudit(null);
    setError(null);
    setSource(null);
    setLoading(true);

    try {
      let blob: Blob = file;
      try {
        blob = await downscaleImage(file);
      } catch {
        // Browser couldn't decode it (e.g. HEIC); send the original and let the server validate.
      }
      if (id !== requestId.current) return;

      const body = new FormData();
      body.append("image", blob, blob === file ? file.name : "lease.jpg");
      const res = await fetch("/api/lease", { method: "POST", body, signal: ac.signal });
      const data: unknown = await res.json().catch(() => null);
      if (id !== requestId.current) return;

      if (!res.ok) {
        const msg = (data as { error?: string } | null)?.error;
        setError(msg ?? "Couldn't check the lease right now. Try again.");
        return;
      }
      setAudit(data as LeaseAudit);
      setSource(res.headers.get("X-FloodLease-Source"));
    } catch (err) {
      if (id !== requestId.current || (err instanceof DOMException && err.name === "AbortError")) return;
      setError("No connection. Check your internet and try again.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  return { audit, loading, error, source, upload, reset };
}
