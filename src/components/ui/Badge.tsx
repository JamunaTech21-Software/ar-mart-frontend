import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { en } from "@/i18n/en";

/* PDF page 23: product badges, order-status pills, selectable chips. */

// ---------------------------------------------------------------- product badges

export type ProductBadgeKind = "discount" | "newArrival" | "bestSeller" | "hotDeal" | "preOrder" | "pureNatural" | "default";

const badgeStyles: Record<ProductBadgeKind, string> = {
  discount: "bg-rust text-white font-display",
  newArrival: "bg-primary text-white",
  bestSeller: "bg-primary text-white",
  hotDeal: "bg-red text-white",
  preOrder: "bg-badge-preorder-bg text-badge-preorder-text",
  pureNatural: "border border-green-100 bg-badge-pure-bg text-primary",
  /** Default address (PDF 09). */
  default: "border border-green-100 bg-badge-pure-bg text-primary",
};

type ProductBadgeProps = {
  kind: ProductBadgeKind;
  /** Discount percentage for kind="discount", e.g. 14 → "-14%". */
  percent?: number;
  /** Replaces the text of the kind, e.g. "You" in the staff list. */
  label?: string;
  /** Optional leading icon (the hero's leaf on "Pure & Natural", PDF 01). */
  icon?: ReactNode;
  className?: string;
};

export function ProductBadge({ kind, percent, label, icon, className }: ProductBadgeProps) {
  const text = label ?? (kind === "discount" ? `-${percent ?? 0}%` : en.badge[kind]);
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1 rounded-badge px-2 text-13 leading-none font-semibold whitespace-nowrap",
        badgeStyles[kind],
        className,
      )}
    >
      {icon}
      {text}
    </span>
  );
}

// ------------------------------------------------------------ order-status pills

export type OrderStatus = keyof typeof en.orderStatus;

const statusStyles: Record<OrderStatus, { pill: string; dot: string }> = {
  pending: { pill: "bg-status-pending-bg text-status-pending-text", dot: "bg-status-pending-dot" },
  confirmed: { pill: "bg-status-confirmed-bg text-status-confirmed-text", dot: "bg-status-confirmed-dot" },
  shipped: { pill: "bg-status-shipped-bg text-status-shipped-text", dot: "bg-status-shipped-dot" },
  delivered: { pill: "bg-status-delivered-bg text-status-delivered-text", dot: "bg-status-delivered-dot" },
  cancelled: { pill: "bg-status-cancelled-bg text-status-cancelled-text", dot: "bg-status-cancelled-dot" },
  returned: { pill: "bg-status-returned-bg text-status-returned-text", dot: "bg-status-returned-dot" },
};

/** `label` replaces the name of the status, e.g. "On the way" (PDF 07). */
export function StatusPill({ status, label, className }: { status: OrderStatus; label?: string; className?: string }) {
  const s = statusStyles[status];
  return (
    <span
      className={cn(
        "inline-flex h-[26px] items-center gap-1.5 rounded-pill px-3 text-13 leading-none font-semibold whitespace-nowrap",
        s.pill,
        className,
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-pill", s.dot)} />
      {label ?? en.orderStatus[status]}
    </span>
  );
}

// ----------------------------------------------------------- selectable chips

type ChipProps = Omit<ComponentProps<"button">, "aria-pressed"> & { selected?: boolean };

/** Selectable weight chip (PDF 23, 02, 03). */
export function Chip({ selected = false, className, type = "button", children, ...rest }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex h-[34px] items-center rounded-pill border px-4 text-15 font-medium whitespace-nowrap",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        selected ? "border-primary bg-primary text-white" : "border-border-strong bg-white text-ink hover:border-primary",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
