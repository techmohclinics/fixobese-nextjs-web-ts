"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Unsaved-changes guard (FND-017 AC-7): `beforeunload` for tab close/reload,
 * in-app link clicks, and `requestLeave` for Cancel/Esc. Nothing is asked when
 * the form is pristine or just saved. (Browser Back inside the app is not
 * intercepted: Next.js exposes no hook for it.)
 */
export default function useUnsavedGuard(dirty: boolean) {
  const router = useRouter();
  const [pending, setPending] = useState<(() => void) | null>(null);
  const dirtyRef = useRef(dirty);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey
      )
        return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!anchor || anchor.getAttribute("target") === "_blank") return;
      const url = new URL(
        (anchor as HTMLAnchorElement).href,
        window.location.href,
      );
      if (url.origin !== window.location.origin) return;
      event.preventDefault();
      event.stopPropagation();
      setPending(() => () => router.push(url.pathname + url.search + url.hash));
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, router]);

  /** Run `leave` now if pristine; otherwise ask first. Use for Cancel and Esc. */
  const requestLeave = useCallback((leave: () => void) => {
    if (dirtyRef.current) setPending(() => leave);
    else leave();
  }, []);

  return {
    requestLeave,
    dialogOpen: pending !== null,
    keepEditing: () => setPending(null),
    discard: () => {
      const leave = pending;
      dirtyRef.current = false;
      setPending(null);
      leave?.();
    },
  };
}
