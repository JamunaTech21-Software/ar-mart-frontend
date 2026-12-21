import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { en } from "@/i18n/en";

/*
 * PDF page 33: breadcrumb and pagination. Kept apart from Navigation.tsx, which is client-only:
 * these two are plain links, so server pages can pass `hrefFor` to them.
 */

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
  /** 32px boxes, below the admin tables (PDF 13, 15). */
  compact?: boolean;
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

const pageBoxBase =
  "inline-flex items-center justify-center rounded-md border font-display text-14 font-medium transition-colors " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function Pagination({ page, totalPages, hrefFor, compact = false, className }: PaginationProps) {
  if (totalPages <= 1) return null;
  const pageBox = cn(pageBoxBase, compact ? "relative size-8 before:absolute before:-inset-x-[3px] before:-inset-y-1.5" : "size-9");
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
