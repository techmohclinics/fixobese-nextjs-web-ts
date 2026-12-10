"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { getLastActivity, idleState, onActivity } from "@/lib/idle";

/**
 * Warns before the ERP's 30-minute idle sign-out (FND-011; auth.md "Staff
 * activity"). "Stay signed in" makes one real call (`portal.me.get`), which the
 * ERP counts as activity; nothing runs on a timer to keep a session alive. At
 * zero it checks once: still signed in resets the clock, otherwise sign-in.
 */
export default function IdleWarning() {
  const router = useRouter();
  const { getUiLabel } = useUiLabels();
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);

  const stay = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await apiRequest("/api/auth/session"); // counts as activity on success
      setSecondsLeft(null);
    } catch {
      router.replace("/?reason=timeout");
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [router]);

  useEffect(() => {
    const tick = () => {
      const state = idleState(getLastActivity(), Date.now());
      if (state.expired) void stay();
      else setSecondsLeft(state.warn ? state.secondsLeft : null);
    };
    const id = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    // A real call elsewhere on the page closes the warning at once.
    const off = onActivity(() => setSecondsLeft(null));
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
      off();
    };
  }, [stay]);

  const minutes = Math.floor((secondsLeft ?? 0) / 60);
  const seconds = String((secondsLeft ?? 0) % 60).padStart(2, "0");

  return (
    <Dialog
      closeLabel={getUiLabel("SHELL_IDLE_CLOSE_ARIA")}
      description={getUiLabel("SHELL_IDLE_WARNING_BODY", {
        time: `${minutes}:${seconds}`,
      })}
      footer={
        <LabelButton
          disabled={busy}
          isLoading={busy}
          labelKey="SHELL_IDLE_STAY_BUTTON"
          onClick={stay}
          type="button"
        />
      }
      onOpenChange={(open) => {
        if (!open) void stay();
      }}
      open={secondsLeft !== null}
      role="alertdialog"
      title={getUiLabel("SHELL_IDLE_WARNING_TITLE")}
    >
      <p aria-live="off" className="text-sm text-muted-foreground">
        {getUiLabel("SHELL_IDLE_WARNING_NOTE")}
      </p>
    </Dialog>
  );
}
