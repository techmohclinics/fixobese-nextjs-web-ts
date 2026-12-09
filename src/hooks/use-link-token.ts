"use client";

import { useEffect, useState } from "react";

/**
 * Reads `?token=` once and removes it from the address bar (auth.md "Security"),
 * keeping it only in memory. `null` = no token in the link.
 */
export default function useLinkToken() {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const url = new URL(window.location.href);
    const value = url.searchParams.get("token");
    if (value) {
      url.searchParams.delete("token");
      window.history.replaceState(
        null,
        "",
        url.pathname + url.search + url.hash,
      );
    }
    // Reading the address bar is the point of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(value);
  }, []);
  return token;
}
