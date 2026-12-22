import type { AdminOrderTab } from "@/lib/api/admin-types";

/* What the address can say about the order list (AM-111). Somebody can type anything into it. */

export const TABS = ["all", "pending", "confirmed", "shipped", "delivered", "cancelled", "returned"] as const;
export const PERIODS = ["all", "today", "7d", "30d"] as const;
export const PAYMENTS = ["COD", "BKASH", "NAGAD", "CARD"] as const;
export const PAYMENT_STATUSES = ["UNPAID", "PAID", "FAILED", "REFUNDED"] as const;

export type OrderFilters = {
  tab: AdminOrderTab;
  q: string;
  period: (typeof PERIODS)[number];
  payment: string;
  zone: string;
  paymentStatus: string;
  from: string;
  to: string;
  unpaidCards: boolean;
  page: number;
};

const known = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T =>
  value && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
const isDay = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : "");

export function readFilters(params: URLSearchParams): OrderFilters {
  let from = isDay(params.get("from"));
  let to = isDay(params.get("to"));
  if (from && to && from > to) [from, to] = [to, from];
  return {
    tab: known(params.get("tab"), TABS, "all"),
    q: params.get("q")?.trim().slice(0, 100) ?? "",
    period: known(params.get("period"), PERIODS, "all"),
    payment: known(params.get("payment"), PAYMENTS, "" as never) ?? "",
    zone: /^\d{1,9}$/.test(params.get("zone") ?? "") ? String(params.get("zone")) : "",
    paymentStatus: known(params.get("paymentStatus"), PAYMENT_STATUSES, "" as never) ?? "",
    from,
    to,
    unpaidCards: params.get("unpaidCards") === "true",
    page: Math.max(1, Math.trunc(Number(params.get("page"))) || 1),
  };
}

/** For the API: empty values are left out by the client. Own days replace the period. */
export function toQuery(f: OrderFilters): Record<string, string | number> {
  const days = Boolean(f.from || f.to);
  return {
    tab: f.tab,
    q: f.q,
    period: days ? "all" : f.period,
    payment: f.payment,
    zone: f.zone,
    paymentStatus: f.paymentStatus,
    from: f.from,
    to: f.to,
    unpaidCards: f.unpaidCards ? "true" : "",
    page: f.page,
  };
}

/** Filters behind "More filters". */
export const moreCount = (f: OrderFilters) => [f.paymentStatus, f.from || f.to, f.unpaidCards].filter(Boolean).length;
export const isFiltered = (f: OrderFilters) => Boolean(f.q || f.period !== "all" || f.payment || f.zone) || moreCount(f) > 0;

/** Everything back to the start; the tab stays. */
export const NO_FILTERS = { q: null, period: null, payment: null, zone: null, paymentStatus: null, from: null, to: null, unpaidCards: null, page: null };
