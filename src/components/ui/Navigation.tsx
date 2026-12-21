"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { en } from "@/i18n/en";

/* PDF page 33: checkout steps, tabs, segmented filter. Breadcrumb and pagination: PageNavigation.tsx. */

// -------------------------------------------------------------- checkout steps

type CheckoutStepsProps = {
  /** 0-based index of the current step. Earlier steps show a tick; `steps.length` means that all are done. */
  current: number;
  steps?: readonly string[];
  className?: string;
};

export function CheckoutSteps({ current, steps = en.checkout.steps, className }: CheckoutStepsProps) {
  return (
    <nav aria-label={en.checkout.stepsLabel} className={className}>
      <ol className="flex items-center gap-3 md:gap-4">
        {steps.map((label, i) => {
          const done = i < current;
          const active = i === current;
          const named = active || (current >= steps.length && i === steps.length - 1);
          return (
            <li key={label} className={cn("flex min-w-0 items-center gap-3 md:gap-4", i < steps.length - 1 ? "flex-1" : "shrink-0", active && "max-md:min-w-max")}>
              <span className="flex min-w-0 items-center gap-2.5" aria-current={active ? "step" : undefined}>
                <span
                  className={cn(
                    "inline-flex size-8 shrink-0 items-center justify-center rounded-pill font-display text-14 font-semibold",
                    done && "bg-primary text-white",
                    active && "border-[1.5px] border-primary bg-white text-primary",
                    !done && !active && "border-[1.5px] border-line bg-white text-muted",
                  )}
                >
                  {done ? <Check size={16} strokeWidth={3} aria-hidden="true" /> : i + 1}
                </span>
                <span
                  className={cn(
                    "truncate text-14 font-semibold md:text-16",
                    // On phones only the current (or last) step's label is shown, so the bar never overflows.
                    !named && "max-md:sr-only",
                    done || active ? "text-ink" : "text-muted",
                  )}
                >
                  {label}
                </span>
              </span>
              {i < steps.length - 1 ? (
                <span aria-hidden="true" className={cn("h-0.5 min-w-4 flex-1 rounded-pill", done ? "bg-primary" : "bg-line")} />
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// ------------------------------------------------------------------------ tabs

type Tab = { id: string; label: ReactNode };

type TabsProps = {
  tabs: readonly Tab[];
  value: string;
  onValueChange: (id: string) => void;
  /** Accessible name for the tab list. */
  label: string;
  className?: string;
};

/**
 * Underlined tabs (product detail: Description / How to use / Reviews).
 * Render each panel as <div role="tabpanel" id={`tabpanel-${id}`} aria-labelledby={`tab-${id}`}>.
 */
export function Tabs({ tabs, value, onValueChange, label, className }: TabsProps) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = tabs.findIndex((t) => t.id === value);
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onValueChange(tabs[next].id);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn("flex overflow-x-auto border-b border-border-strong [scrollbar-width:none]", className)}
    >
      {tabs.map((t, i) => {
        const selected = t.id === value;
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={selected}
            aria-controls={`tabpanel-${t.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onValueChange(t.id)}
            className={cn(
              "-mb-px shrink-0 border-b-[3px] px-4 pt-2 pb-3 text-16 whitespace-nowrap transition-colors md:px-6",
              "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
              selected ? "border-primary font-semibold text-primary" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------- segmented control

type Segment = { id: string; label: ReactNode };

type SegmentedControlProps = {
  segments: readonly Segment[];
  value: string;
  onValueChange: (id: string) => void;
  label: string;
  /** 32px high, in the label line of a field (admin forms). */
  compact?: boolean;
  className?: string;
};

/** Sand track with a raised white "thumb" (order filters, PDF 33, 09). On phones the segments share the width. */
export function SegmentedControl({
  segments,
  value,
  onValueChange,
  label,
  compact = false,
  className,
}: SegmentedControlProps) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "inline-flex items-center rounded-lg bg-sand",
        compact ? "h-8 gap-0.5 p-0.5" : "h-control gap-1 p-1",
        className,
      )}
    >
      {segments.map((s) => {
        const selected = s.id === value;
        return (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onValueChange(s.id)}
            className={cn(
              "inline-flex h-full items-center justify-center rounded-sm whitespace-nowrap transition-colors max-md:flex-auto",
              compact
                ? "relative px-3 text-13 before:absolute before:inset-x-0 before:-inset-y-2"
                : "px-4 text-15 max-md:px-2 max-md:text-14",
              "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary",
              selected ? "bg-white font-semibold text-ink shadow-segment" : "font-medium text-muted hover:text-ink",
            )}
          >
            {s.label}
          </button>
        );
      })}
    </div>
  );
}
