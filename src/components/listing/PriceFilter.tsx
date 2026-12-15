"use client";

import { useState } from "react";
import { en } from "@/i18n/en";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/format";
import { useListing } from "./ListingProvider";

const t = en.listing;

/** The native range inputs lie on top of each other; only their round handles react to the pointer. */
const range = cn(
  "pointer-events-none absolute inset-x-0 top-0 m-0 h-[18px] w-full appearance-none bg-transparent outline-none",
  "[&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:bg-transparent",
  "[&::-webkit-slider-thumb]:pointer-events-auto [&::-moz-range-thumb]:pointer-events-auto",
  "[&::-webkit-slider-thumb]:size-[18px] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none",
  "[&::-webkit-slider-thumb]:rounded-pill [&::-webkit-slider-thumb]:border-3 [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-white",
  "[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-[18px] [&::-moz-range-thumb]:cursor-pointer",
  "[&::-moz-range-thumb]:rounded-pill [&::-moz-range-thumb]:border-3 [&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:bg-white",
  "focus-visible:[&::-webkit-slider-thumb]:outline-2 focus-visible:[&::-webkit-slider-thumb]:outline-offset-2 focus-visible:[&::-webkit-slider-thumb]:outline-primary",
  "focus-visible:[&::-moz-range-thumb]:outline-2 focus-visible:[&::-moz-range-thumb]:outline-offset-2 focus-visible:[&::-moz-range-thumb]:outline-primary",
);

/**
 * Price slider with two handles and two amount boxes (PDF 02). The list is reloaded when a handle is
 * released or an amount is entered, not while dragging.
 */
export function PriceFilter({ bounds }: { bounds: { min: number; max: number } }) {
  const { filters, apply } = useListing();
  // Prices come from the API with decimals at most; the slider works in whole Taka.
  const lowest = Math.floor(bounds.min);
  const highest = Math.ceil(bounds.max);
  const clamp = (n: number) => Math.min(highest, Math.max(lowest, n));
  const applied: [number, number] = [clamp(filters.minPrice ?? lowest), clamp(filters.maxPrice ?? highest)];

  const [draft, setDraft] = useState(applied);
  // Follow the URL when the filters change elsewhere (Back, "Clear all", another filter).
  const key = applied.join();
  const [syncedKey, setSyncedKey] = useState(key);
  if (syncedKey !== key) {
    setSyncedKey(key);
    setDraft(applied);
  }

  function commit([min, max]: [number, number]) {
    const next: [number, number] = [clamp(Math.min(min, max)), clamp(Math.max(min, max))];
    setDraft(next);
    if (next.join() === key) return;
    // A handle at the end of the slider means "no limit", so it is left out of the URL.
    apply({
      minPrice: next[0] > lowest ? next[0] : null,
      maxPrice: next[1] < highest ? next[1] : null,
    });
  }

  const span = Math.max(1, highest - lowest);
  const position = (n: number) => `calc(9px + (100% - 18px) * ${(n - lowest) / span})`;
  const fixed = lowest === highest;

  return (
    <>
      <div className="relative mt-[7px] h-[18px]">
        <span aria-hidden="true" className="absolute inset-x-1.5 top-1.5 h-1.5 rounded-pill bg-sand" />
        <span
          aria-hidden="true"
          className="absolute top-1.5 h-1.5 bg-primary"
          style={{ left: position(draft[0]), right: `calc(100% - ${position(draft[1])})` }}
        />
        {([0, 1] as const).map((i) => (
          <input
            key={i}
            type="range"
            min={lowest}
            max={highest}
            value={draft[i]}
            disabled={fixed}
            aria-label={i === 0 ? t.minPrice : t.maxPrice}
            aria-valuetext={formatTaka(draft[i])}
            onChange={(e) => {
              const n = Number(e.target.value);
              // The handles stop at each other.
              setDraft(i === 0 ? [Math.min(n, draft[1]), draft[1]] : [draft[0], Math.max(n, draft[0])]);
            }}
            onPointerUp={() => commit(draft)}
            onKeyUp={() => commit(draft)}
            onBlur={() => commit(draft)}
            // With both handles at the right end, the left one must stay on top to be reachable.
            className={cn(range, i === 0 && draft[0] > lowest + span / 2 && "z-10")}
          />
        ))}
      </div>
      <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-muted">
        <AmountBox label={t.minPrice} value={draft[0]} onEnter={(n) => commit([n, draft[1]])} />
        <span aria-hidden="true">–</span>
        <AmountBox label={t.maxPrice} value={draft[1]} onEnter={(n) => commit([draft[0], n])} />
      </div>
    </>
  );
}

/** Shows "৳100"; accepts a typed amount with or without the sign. */
function AmountBox({ label, value, onEnter }: { label: string; value: number; onEnter: (n: number) => void }) {
  const [text, setText] = useState<string | null>(null);

  function enter() {
    if (text === null) return;
    const digits = text.replace(/\D/g, "");
    setText(null);
    if (digits) onEnter(Number(digits));
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={label}
      value={text ?? formatTaka(value)}
      onChange={(e) => setText(e.target.value)}
      onFocus={(e) => e.target.select()}
      onBlur={enter}
      onKeyDown={(e) => {
        if (e.key === "Enter") enter();
      }}
      className="h-[38px] w-full min-w-0 rounded-md border border-border-strong bg-white px-3.5 text-15 text-ink outline-none focus:border-primary"
    />
  );
}
