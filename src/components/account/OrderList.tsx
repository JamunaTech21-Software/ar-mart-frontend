"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Alert, Button, ButtonLink, Pagination, SegmentedControl } from "@/components/ui";
import { OrderPill } from "@/components/order/OrderCards";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { api, userMessage } from "@/lib/api";
import { orderFilters, type OrderFilter, type OrderListItem, type ReorderProblem } from "@/lib/api/order-types";
import { openCart, reorder } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { formatOrderDay, formatTaka } from "@/lib/format";
import { showError, showWarning } from "@/lib/notice";

const t = en.account.orders;
const PAGE_SIZE = 10;
const RECENT = 4;

const filters = orderFilters.map((id) => ({ id, label: t.filters[id] }));
const isFilter = (value: string | null): value is OrderFilter => orderFilters.some((id) => id === value);

function hrefFor(filter: OrderFilter, page: number) {
  const query = new URLSearchParams();
  if (filter !== "all") query.set("filter", filter);
  if (page > 1) query.set("page", String(page));
  return query.size > 0 ? `${routes.orders}?${query}` : routes.orders;
}

/** "My orders" with filter and page numbers (PDF 09); both are in the address, so "Back" works. */
export function MyOrders() {
  const router = useRouter();
  const params = useSearchParams();
  const wanted = params.get("filter");
  const filter = isFilter(wanted) ? wanted : "all";
  const page = Math.max(1, Math.trunc(Number(params.get("page"))) || 1);

  return (
    <OrdersCard
      heading="h1"
      filter={filter}
      page={page}
      limit={PAGE_SIZE}
      action={
        <SegmentedControl
          label={t.filterLabel}
          segments={filters}
          value={filter}
          onValueChange={(id) => isFilter(id) && router.push(hrefFor(id, 1), { scroll: false })}
          className="max-md:w-full"
        />
      }
    />
  );
}

/** The newest orders on the dashboard. */
export function RecentOrders() {
  return (
    <OrdersCard
      heading="h2"
      filter="all"
      page={1}
      limit={RECENT}
      action={
        <Link href={routes.orders} className="text-15 font-semibold text-primary hover:underline">
          {t.viewAll}
        </Link>
      }
    />
  );
}

type OrdersCardProps = {
  heading: "h1" | "h2";
  filter: OrderFilter;
  page: number;
  limit: number;
  action: ReactNode;
};

function OrdersCard({ heading: Heading, filter, page, limit, action }: OrdersCardProps) {
  const router = useRouter();
  const [list, setList] = useState<{ key: string; orders: OrderListItem[]; totalPages: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const paged = limit === PAGE_SIZE;
  const key = `${filter}-${page}`;

  useEffect(() => {
    let current = true;
    api
      .get<OrderListItem[]>("/me/orders", { query: { filter, page, limit } })
      .then(({ data, meta }) => {
        if (!current) return;
        const totalPages = meta?.totalPages ?? 1;
        if (data.length === 0 && page > 1) return router.replace(hrefFor(filter, Math.max(1, totalPages)));
        setList({ key: `${filter}-${page}`, orders: data, totalPages });
        setError(null);
      })
      .catch((err: unknown) => current && setError(userMessage(err)));
    return () => {
      current = false;
    };
  }, [filter, page, limit, attempt, router]);

  // The previous rows stay, pale, until the new ones are there.
  const waiting = list !== null && list.key !== key;

  return (
    <section className="overflow-hidden rounded-card border border-border bg-white">
      <div
        className={cn(
          "flex items-center justify-between gap-x-4 gap-y-3 p-4 md:min-h-20 md:px-[23px] md:py-[18px]",
          paged && "max-md:flex-col max-md:items-start",
        )}
      >
        <Heading className="text-20 font-bold text-ink">{t.title}</Heading>
        {action}
      </div>
      {error ? (
        <div className="flex flex-col items-start gap-3.5 border-t border-border p-4 md:px-[23px]">
          <Alert tone="error" className="w-full">
            {error}
          </Alert>
          <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>
            {en.account.tryAgain}
          </Button>
        </div>
      ) : list === null ? (
        <p role="status" className="border-t border-border p-4 text-15 text-muted md:px-[23px]">
          {en.home.loading}
        </p>
      ) : (
        <div aria-busy={waiting} className={cn("transition-opacity", waiting && "opacity-50")}>
          {list.orders.length > 0 ? (
            <Orders orders={list.orders} />
          ) : (
            <div className="flex flex-col items-center gap-4 border-t border-border px-5 py-10 text-center">
              <p className="text-16 text-ink">{filter === "all" ? t.empty : t.emptyFilter}</p>
              <ButtonLink href={routes.popular} variant="outline" size="sm">
                {en.account.wishlist.browse}
              </ButtonLink>
            </div>
          )}
          {paged && list.totalPages > 1 ? (
            <Pagination
              className="px-4 py-5"
              page={page}
              totalPages={list.totalPages}
              hrefFor={(n) => hrefFor(filter, n)}
            />
          ) : null}
        </div>
      )}
    </section>
  );
}

/** A table, and below 768px one block per order, because the six columns do not fit there. */
function Orders({ orders }: { orders: OrderListItem[] }) {
  const { busy, orderAgain } = useOrderAgain();
  const actionFor = (order: OrderListItem) => (
    <OrderAction order={order} busy={busy === order.orderNo} onOrderAgain={() => void orderAgain(order.orderNo)} />
  );
  const head = "px-3 py-2.5 text-left text-14 font-semibold text-muted first:pl-4 lg:first:pl-[17px]";
  const cell = "h-[59px] border-b border-border px-3 text-15 text-ink first:pl-4 lg:first:pl-[17px]";
  return (
    <>
      <table className="hidden w-full border-collapse md:table">
        <thead className="border-b border-border bg-sand">
          <tr>
            <th scope="col" className={cn(head, "w-[17.6%]")}>
              {t.columns.orderNo}
            </th>
            <th scope="col" className={cn(head, "w-[17%]")}>
              {t.columns.date}
            </th>
            <th scope="col" className={cn(head, "w-[9%]")}>
              {t.columns.items}
            </th>
            <th scope="col" className={cn(head, "w-[13%]")}>
              {t.columns.total}
            </th>
            <th scope="col" className={head}>
              {t.columns.status}
            </th>
            <th scope="col" className={head}>
              <span className="sr-only">{t.columns.action}</span>
            </th>
          </tr>
        </thead>
        <tbody className="[&>tr:last-child>td]:border-b-0">
          {orders.map((order) => (
            <tr key={order.orderNo}>
              <td className={cell}>
                <OrderLink orderNo={order.orderNo} />
              </td>
              <td className={cn(cell, "whitespace-nowrap")}>{formatOrderDay(order.createdAt)}</td>
              <td className={cn(cell, "whitespace-nowrap")}>{t.items(order.itemCount)}</td>
              <td className={cn(cell, "font-display font-semibold")}>{formatTaka(order.total)}</td>
              <td className={cell}>
                <OrderPill status={order.status} />
              </td>
              <td className={cn(cell, "pr-4 text-right")}>{actionFor(order)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="border-t border-border md:hidden">
        {orders.map((order) => (
          <li key={order.orderNo} className="flex flex-col gap-2.5 border-b border-border px-4 py-3.5 last:border-b-0">
            <div className="flex items-center justify-between gap-3">
              <OrderLink orderNo={order.orderNo} />
              <OrderPill status={order.status} />
            </div>
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-14 text-muted">
                  {formatOrderDay(order.createdAt)} · {t.items(order.itemCount)}
                </p>
                <p className="font-display text-15 font-semibold text-ink">{formatTaka(order.total)}</p>
              </div>
              {actionFor(order)}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

const OrderLink = ({ orderNo }: { orderNo: string }) => (
  <Link
    href={routes.order(orderNo)}
    className="relative text-15 font-semibold whitespace-nowrap text-ink before:absolute before:inset-x-0 before:-inset-y-2.5 hover:text-primary hover:underline"
  >
    #{orderNo}
  </Link>
);

// The ::before keeps a 44px touch target.
const small = "relative before:absolute before:inset-x-0 before:-inset-y-1.5";

/** Delivered orders can be ordered again; all others open their details (PDF 09). */
function OrderAction({ order, busy, onOrderAgain }: { order: OrderListItem; busy: boolean; onOrderAgain: () => void }) {
  if (order.status !== "DELIVERED") {
    return (
      <ButtonLink
        href={routes.order(order.orderNo)}
        variant="outline"
        size="sm"
        aria-label={t.detailsOf(order.orderNo)}
        className={small}
      >
        {t.details}
      </ButtonLink>
    );
  }
  return (
    <Button
      variant="outline"
      size="sm"
      aria-busy={busy}
      aria-label={t.orderAgainOf(order.orderNo)}
      onClick={onOrderAgain}
      className={cn(small, busy && "opacity-60")}
    >
      {t.orderAgain}
    </Button>
  );
}

/** Puts the products of an order into the cart and opens it, with a warning for what is missing (AM-68). */
function useOrderAgain() {
  const [busy, setBusy] = useState<string | null>(null);

  async function orderAgain(orderNo: string) {
    if (busy) return;
    setBusy(orderNo);
    try {
      const { addedCount, problems } = await reorder(orderNo);
      const messages = problems.map(problemText);
      if (addedCount > 0) openCart(messages);
      else showWarning(messages.join(" ") || t.problems.none);
    } catch (err) {
      showError(userMessage(err));
    } finally {
      setBusy(null);
    }
  }

  return { busy, orderAgain };
}

function problemText({ nameEn, variantLabelEn, reason, quantity }: ReorderProblem): string {
  const name = `${nameEn} ${variantLabelEn}`;
  switch (reason) {
    case "OUT_OF_STOCK":
      return t.problems.outOfStock(name);
    case "QUANTITY_REDUCED":
      return t.problems.reduced(name, quantity);
    case "CART_FULL":
      return t.problems.cartFull(name);
    default:
      return t.problems.unavailable(name);
  }
}
