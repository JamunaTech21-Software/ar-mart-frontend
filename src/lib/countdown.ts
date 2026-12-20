"use client";

import { useEffect, useState } from "react";

/** Counts down to zero by the clock, so it stays right when the tab was in the background. */
export function useCountdown() {
  const [endsAt, setEndsAt] = useState(0);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!endsAt) return;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSeconds(left);
      if (left === 0) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [endsAt]);

  function start(from: number) {
    setSeconds(from);
    setEndsAt(Date.now() + from * 1000);
  }

  return { seconds, start };
}
