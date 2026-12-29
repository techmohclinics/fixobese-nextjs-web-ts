"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "@/lib/api/client";
import { clinicOpenOf } from "@/lib/portal-user";
import type { Me } from "@/lib/auth/types";

/** The ERP works `open_now` out when it answers, so it is asked again at most this often. */
const MIN_GAP_MS = 30_000;

/**
 * Whether the clinic is open now, for the profile card. Starts from what the page loaded with
 * and asks `me` again when the person returns to the tab or `refreshWhen` turns true (the
 * profile card opening). A failed refresh keeps what is shown.
 */
export default function useClinicOpen(
  initial: boolean | null | undefined,
  refreshWhen = false,
) {
  const [fresh, setFresh] = useState<boolean | null | undefined>(undefined);
  const last = useRef(0);
  const loading = useRef(false);

  const refresh = useCallback(async () => {
    if (loading.current || Date.now() - last.current < MIN_GAP_MS) return;
    loading.current = true;
    try {
      const { data } = await apiRequest<{ me: Me }>("/api/auth/session");
      last.current = Date.now();
      setFresh(clinicOpenOf(data.me));
    } catch {
      // Keep what is shown.
    } finally {
      loading.current = false;
    }
  }, []);

  useEffect(() => {
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  useEffect(() => {
    // The page just loaded with a fresh answer: count it as the last one.
    if (last.current === 0) last.current = Date.now();
  }, []);

  useEffect(() => {
    if (!refreshWhen) return;
    const go = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(go);
  }, [refreshWhen, refresh]);

  return fresh === undefined ? initial : fresh;
}
