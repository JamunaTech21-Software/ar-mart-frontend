"use client";

import Link from "next/link";
import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { en } from "@/i18n/en";

/* PDF page 33: checkout steps, tabs, breadcrumb, pagination, segmented filter. */

// -------------------------------------------------------------- checkout steps

type CheckoutStepsProps = {
  /** 0-based index of the current step. Earlier steps show a tick. */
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
          return (
            <li key={label} className={cn("flex min-w-0 items-center gap-3 md:gap-4", i < steps.length - 1 ? "flex-1" : "shrink-0")}>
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
                    // On phones only the current step's label is shown, so the bar never overflows.
                    !active && "max-md:sr-only",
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

// ------------------------------------------------------------------ breadcrumb

export type Crumb = { label: string; href?: string };

/** Breadcrumb trail; the last item is the current page (PDF 33, 02, 03). */
export function Breadcrumb({ items, className }: { items: readonly Crumb[]; className?: string }) {
  return (
    <nav aria-label={en.common.breadcrumb} className={className}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-14 text-muted">
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${c.label}-${i}`} className="flex items-center gap-2">
              {last || !c.href ? (
                <span aria-current={last ? "page" : undefined} className={cn(last && "font-semibold text-ink")}>
                  {c.label}
                </span>
              ) : (
                <Link href={c.href} className="hover:text-primary">
                  {c.label}
                </Link>
              )}
              {!last ? (
                <ChevronRight size={12} strokeWidth={2} aria-hidden="true" className="text-subtle" />
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// ------------------------------------------------------------------ pagination

type PaginationProps = {
  page: number;
  totalPages: number;
  /** Builds the link for a page (keeps pagination crawlable). */
  hrefFor: (page: number) => string;
  className?: string;
};

/** Returns e.g. [1, 2, 3, "…", 10]; at most 7 slots. */
function pageList(page: number, total: number): Array<number | "…"> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, page - 1, page, page + 1]);
  const nums = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: Array<number | "…"> = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}

const pageBox =
  "inline-flex size-9 items-center justify-center rounded-md border font-display text-14 font-medium transition-colors " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function Pagination({ page, totalPages, hrefFor, className }: PaginationProps) {
  if (totalPages <= 1) return null;
  const idle = "border-border-strong bg-white text-ink hover:border-primary";
  const off = "pointer-events-none border-border bg-white text-subtle";

  return (
    <nav aria-label={en.pagination.label} className={className}>
      <ul className="flex flex-wrap items-center justify-center gap-1.5">
        <li>
          {page > 1 ? (
            <Link href={hrefFor(page - 1)} aria-label={en.pagination.previous} rel="prev" className={cn(pageBox, idle)}>
              <ChevronLeft size={14} aria-hidden="true" />
            </Link>
          ) : (
            <span aria-hidden="true" className={cn(pageBox, off)}>
              <ChevronLeft size={14} />
            </span>
          )}
        </li>
        {pageList(page, totalPages).map((n, i) =>
          n === "…" ? (
            <li key={`gap-${i}`} aria-hidden="true" className="px-1 text-muted">
              …
            </li>
          ) : (
            <li key={n}>
              <Link
                href={hrefFor(n)}
                aria-label={en.pagination.page(n)}
                aria-current={n === page ? "page" : undefined}
                className={cn(pageBox, n === page ? "border-primary bg-primary text-white" : idle)}
              >
                {n}
              </Link>
            </li>
          ),
        )}
        <li>
          {page < totalPages ? (
            <Link href={hrefFor(page + 1)} aria-label={en.pagination.next} rel="next" className={cn(pageBox, idle)}>
              <ChevronRight size={14} aria-hidden="true" />
            </Link>
          ) : (
            <span aria-hidden="true" className={cn(pageBox, off)}>
              <ChevronRight size={14} />
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}

// ---------------------------------------------------------- segmented control

type Segment = { id: string; label: ReactNode };

type SegmentedControlProps = {
  segments: readonly Segment[];
  value: string;
  onValueChange: (id: string) => void;
  label: string;
  className?: string;
};

/** Sand track with a raised white "thumb" (admin order filters, PDF 33). */
export function SegmentedControl({ segments, value, onValueChange, label, className }: SegmentedControlProps) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("inline-flex h-control items-center gap-1 rounded-lg bg-sand p-1", className)}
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
              "inline-flex h-full items-center rounded-sm px-4 text-15 whitespace-nowrap transition-colors",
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
