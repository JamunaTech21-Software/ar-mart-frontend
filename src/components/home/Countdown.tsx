"use client";

import { Fragment, useEffect, useState } from "react";
import { en } from "@/i18n/en";

const pad = (n: number) => String(n).padStart(2, "0");

/** Dark HH : MM : SS boxes (PDF 01, 10). Sales longer than a day show the total hours. */
export function CountdownBoxes({ values }: { values: readonly string[] }) {
  return (
    <span aria-hidden="true" className="inline-flex items-center gap-1.5 font-display font-bold text-ink">
      {values.map((value, i) => (
        <Fragment key={i}>
          {i > 0 ? <span>:</span> : null}
          <span className="inline-flex h-6 min-w-7 items-center justify-center rounded-badge bg-ink px-1.5 text-13 text-white tabular-nums md:h-8 md:min-w-[38px] md:text-16">
            {value}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

/**
 * Counts down from the time left as measured by the server, so a wrong clock on the visitor's
 * device does not matter: only the time passed since the page opened is read from the device.
 */
export function Countdown({ remainingMs }: { remainingMs: number }) {
  const [left, setLeft] = useState(remainingMs);

  useEffect(() => {
    const startedAt = Date.now();
    const timer = setInterval(() => {
      const next = Math.max(0, remainingMs - (Date.now() - startedAt));
      setLeft(next);
      if (next === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [remainingMs]);

  const seconds = Math.floor(Math.max(0, left) / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return (
    <>
      <span className="sr-only">{en.home.timeLeft(hours, minutes)}</span>
      <CountdownBoxes values={[pad(hours), pad(minutes), pad(seconds % 60)]} />
    </>
  );
}
