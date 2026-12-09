"use client";

import { useCallback, useEffect, useState } from "react";

/** Whole seconds left, ticking once per second; `restart(n)` starts again from n. */
export default function useCountdown(initial: number) {
  const [endsAt, setEndsAt] = useState(() => Date.now() + initial * 1000);
  const [left, setLeft] = useState(initial);
  useEffect(() => {
    const tick = () =>
      setLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  const restart = useCallback(
    (seconds: number) => setEndsAt(Date.now() + seconds * 1000),
    [],
  );
  return { left, restart };
}
