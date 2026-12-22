import Link from "next/link";
import { Check, Eye, Printer, X } from "lucide-react";
import { OrderPill } from "@/components/order/OrderCards";
import { Checkbox, StatusPill, type OrderStatus } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { AdminOrderRow } from "@/lib/api/admin-types";
import type { PaymentStatus } from "@/lib/api/order-types";
import { cn } from "@/lib/cn";
import { formatShortMoment, formatTaka } from "@/lib/format";
import { RowMenu, type MenuItem } from "./RowMenu";

const t = en.admin.orders;

/**
 * Columns as measured in PDF 13. Below 1280px there is less
 * room, so the number of items goes under the total and the date under the status. Phones show a block per order.
 */
const columns =
  "md:grid md:items-center md:grid-cols-[44px_98px_minmax(0,1.7fr)_0px_80px_minmax(92px,0.9fr)_minmax(124px,1fr)_0px_92px] " +
  "xl:grid-cols-[50px_minmax(104px,0.85fr)_minmax(0,1.7fr)_64px_78px_minmax(110px,1fr)_minmax(120px,1fr)_minmax(124px,1.05fr)_100px]";

export type RowAction = "confirm" | "cancel" | "invoice";

type OrderRowsProps = {
  rows: AdminOrderRow[];
  selected: ReadonlySet<string>;
  onSelect: (orderNos: string[], on: boolean) => void;
  onAction: (order: AdminOrderRow, action: RowAction) => void;
};

/** Paid in green, Unpaid in yellow, Refunded in grey (PDF 13). */
const paymentPills: Record<PaymentStatus, OrderStatus> = {
  PAID: "confirmed",
  UNPAID: "pending",
  FAILED: "cancelled",
  REFUNDED: "returned",
};

export function PaymentPill({ status }: { status: PaymentStatus }) {
  return <StatusPill status={paymentPills[status]} label={t.paymentStatuses[status]} />;
}

/** "RA" for Rahima Akter. Bangla names work too. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = (w: string | undefined) => (w ? [...w][0] : "");
  return (first(words[0]) + (words.length > 1 ? first(words.at(-1)) : "")).toUpperCase();
}

export function OrderRows({ rows, selected, onSelect, onAction }: OrderRowsProps) {
  const nos = rows.map((o) => o.orderNo);
  const some = nos.some((no) => selected.has(no));
  const all = nos.length > 0 && nos.every((no) => selected.has(no));
  const head = "text-12 font-semibold tracking-[0.06em] whitespace-nowrap text-muted uppercase";
  return (
    <div role="table" aria-label={t.title}>
      <div role="rowgroup">
        <div role="row" className={cn(columns, "flex h-[46px] items-center border-y border-border bg-sand", head)}>
          <span role="columnheader" className="flex pl-4 md:pl-[19px]">
            <Checkbox
              compact
              checked={all}
              indeterminate={some && !all}
              onChange={(e) => onSelect(nos, e.target.checked)}
              // Phones have no column titles, so the text is visible there.
              label={<span className="text-14 font-medium tracking-normal text-ink normal-case md:sr-only">{t.selectPage}</span>}
            />
          </span>
          <span role="columnheader" className="max-md:sr-only">{t.columns.order}</span>
          <span role="columnheader" className="max-md:sr-only">{t.columns.customer}</span>
          <span role="columnheader" className="overflow-hidden max-md:sr-only max-xl:invisible">
            {t.columns.items}
          </span>
          <span role="columnheader" className="text-right max-md:sr-only">
            {t.columns.total}
          </span>
          <span role="columnheader" className="pl-4 max-md:sr-only xl:pl-6">
            {t.columns.payment}
          </span>
          <span role="columnheader" className="max-md:sr-only">{t.columns.status}</span>
          <span role="columnheader" className="overflow-hidden max-md:sr-only max-xl:invisible">
            {t.columns.date}
          </span>
          <span role="columnheader" className="max-md:sr-only">
            <span className="sr-only">{t.columns.actions}</span>
          </span>
        </div>
      </div>
      <div role="rowgroup">
        {rows.map((order) => (
          <Row key={order.orderNo} order={order} selected={selected.has(order.orderNo)} onSelect={onSelect} onAction={onAction} />
        ))}
      </div>
    </div>
  );
}

type RowProps = Omit<OrderRowsProps, "rows" | "selected"> & { order: AdminOrderRow; selected: boolean };

function Row({ order: o, selected, onSelect, onAction }: RowProps) {
  const place = `${o.thana.nameEn}, ${o.district.nameEn}`;
  const moment = formatShortMoment(o.receivedAt);
  const items: MenuItem[] = [];
  if (o.nextStatuses.includes("CONFIRMED"))
    items.push({ id: "confirm", label: t.menu.confirm, icon: <Check size={16} strokeWidth={2.25} aria-hidden="true" />, onSelect: () => onAction(o, "confirm") });
  items.push({ id: "invoice", label: t.menu.invoice, icon: <Printer size={16} strokeWidth={2} aria-hidden="true" />, onSelect: () => onAction(o, "invoice") });
  if (o.nextStatuses.includes("CANCELLED"))
    items.push({ id: "cancel", label: t.menu.cancel, icon: <X size={16} strokeWidth={2.25} aria-hidden="true" />, danger: true, onSelect: () => onAction(o, "cancel") });

  return (
    <div
      role="row"
      aria-selected={selected}
      className={cn(
        columns,
        "relative grid grid-cols-[auto_1fr_auto] gap-x-3 border-b border-border px-4 py-3.5 md:min-h-[71px] md:gap-x-0 md:p-0",
        selected ? "bg-green-50" : "bg-white",
      )}
    >
      <div role="cell" className="flex pt-0.5 md:pt-0 md:pl-[19px]">
        <Checkbox
          compact
          checked={selected}
          onChange={(e) => onSelect([o.orderNo], e.target.checked)}
          label={<span className="sr-only">{t.select(o.orderNo)}</span>}
          className="relative before:absolute before:-inset-3"
        />
      </div>
      <div role="cell" className="font-sans text-15 font-bold whitespace-nowrap text-ink">
        #{o.orderNo}
      </div>
      <div role="cell" className="col-start-2 col-end-4 row-start-2 mt-2 flex min-w-0 items-center gap-2.5 md:col-auto md:row-auto md:mt-0 md:pr-3">
        <span
          aria-hidden="true"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-pill bg-green-100 text-12 font-bold text-green-800"
        >
          {initials(o.name)}
        </span>
        <span className="min-w-0 break-words">
          <span className="block text-14 leading-5 font-semibold text-ink">{o.name}</span>
          <span className="block text-13 leading-5 text-muted">{place}</span>
        </span>
      </div>
      <div role="cell" className="col-start-2 row-start-3 mt-2.5 text-14 text-ink md:col-auto md:row-auto md:mt-0 md:overflow-hidden">
        <span className="xl:hidden max-md:inline md:sr-only">{t.itemCount(o.itemCount)}</span>
        <span className="max-xl:hidden">{o.itemCount}</span>
      </div>
      <div
        role="cell"
        className="col-start-3 row-start-3 mt-2.5 text-right font-display text-15 font-semibold text-ink md:col-auto md:row-auto md:mt-0"
      >
        {formatTaka(o.total)}
        <span aria-hidden="true" className="block font-sans text-13 font-normal text-muted max-md:hidden xl:hidden">
          {t.itemCount(o.itemCount)}
        </span>
      </div>
      <div role="cell" className="col-start-2 col-end-4 row-start-4 mt-2 flex flex-wrap items-center gap-2 md:col-auto md:row-auto md:mt-0 md:flex-col md:items-start md:gap-0.5 md:pl-4 xl:pl-6">
        <span className="text-14 text-ink">{t.methods[o.paymentMethod]}</span>
        <PaymentPill status={o.paymentStatus} />
      </div>
      <div role="cell" className="col-start-3 row-start-1 md:col-auto md:row-auto md:pr-2">
        <OrderPill status={o.status} />
        {/* Read here between 768 and 1279px, where the date column is empty. */}
        <span className="mt-1 block text-13 whitespace-nowrap text-muted max-md:hidden xl:hidden">
          {moment}
        </span>
      </div>
      <div role="cell" className="col-start-2 row-start-5 mt-2 text-13 whitespace-nowrap text-muted md:col-auto md:row-auto md:mt-0 md:overflow-hidden md:pr-2 md:max-xl:invisible">
        {moment}
      </div>
      <div role="cell" className="col-start-3 row-start-5 mt-1 flex justify-end gap-1 md:col-auto md:row-auto md:mt-0 md:pr-[19px] max-md:gap-2.5">
        <Link
          href={routes.adminOrder(o.orderNo)}
          aria-label={t.view(o.orderNo)}
          className="relative inline-flex size-[34px] items-center justify-center rounded-md border border-border bg-white text-ink before:absolute before:-inset-[5px] hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Eye size={15} strokeWidth={2} aria-hidden="true" />
        </Link>
        <RowMenu label={t.menu.label(o.orderNo)} items={items} />
      </div>
    </div>
  );
}
