import Link from "next/link";
import { Eye } from "lucide-react";
import { OrderPill } from "@/components/order/OrderCards";
import { StatusPill, type OrderStatus } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { AdminOrderRow } from "@/lib/api/admin-types";
import type { PaymentStatus } from "@/lib/api/order-types";
import { cn } from "@/lib/cn";
import { formatShortMoment, formatTaka } from "@/lib/format";

const t = en.admin.orders;

/**
 * Columns as measured in PDF 13; the checkboxes and the row menu come with AM-112. Below 1280px there is less
 * room, so the number of items goes under the total. Phones show a block per order.
 */
const columns =
  "md:grid md:items-center md:grid-cols-[108px_minmax(0,1.7fr)_0px_84px_minmax(88px,1fr)_minmax(100px,1fr)_minmax(80px,1fr)_54px] " +
  "xl:grid-cols-[minmax(112px,0.9fr)_minmax(0,1.7fr)_64px_78px_minmax(110px,1fr)_minmax(120px,1fr)_minmax(128px,1.1fr)_64px]";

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
function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = (w: string | undefined) => (w ? [...w][0] : "");
  return (first(words[0]) + (words.length > 1 ? first(words.at(-1)) : "")).toUpperCase();
}

export function OrderRows({ rows }: { rows: AdminOrderRow[] }) {
  const head = "text-12 font-semibold tracking-[0.06em] whitespace-nowrap text-muted uppercase";
  return (
    <div role="table" aria-label={t.title}>
      <div role="rowgroup" className="max-md:sr-only">
        <div role="row" className={cn(columns, "h-[46px] border-y border-border bg-sand", head)}>
          <span role="columnheader" className="pl-[19px]">
            {t.columns.order}
          </span>
          <span role="columnheader">{t.columns.customer}</span>
          <span role="columnheader" className="overflow-hidden max-xl:invisible">
            {t.columns.items}
          </span>
          <span role="columnheader" className="text-right">
            {t.columns.total}
          </span>
          <span role="columnheader" className="pl-6">
            {t.columns.payment}
          </span>
          <span role="columnheader">{t.columns.status}</span>
          <span role="columnheader">{t.columns.date}</span>
          <span role="columnheader">
            <span className="sr-only">{t.columns.actions}</span>
          </span>
        </div>
      </div>
      <div role="rowgroup" className="max-md:border-t max-md:border-border">
        {rows.map((order) => (
          <Row key={order.orderNo} order={order} />
        ))}
      </div>
    </div>
  );
}

function Row({ order: o }: { order: AdminOrderRow }) {
  const place = `${o.thana.nameEn}, ${o.district.nameEn}`;
  return (
    <div role="row" className={cn(columns, "relative grid grid-cols-[1fr_auto] gap-x-3 border-b border-border bg-white px-4 py-3.5 md:min-h-[71px] md:gap-x-0 md:p-0")}>
      <div role="cell" className="font-sans text-15 font-bold whitespace-nowrap text-ink md:pl-[19px]">
        #{o.orderNo}
      </div>
      <div role="cell" className="col-span-full row-start-2 mt-2 flex min-w-0 items-center gap-2.5 md:col-auto md:row-auto md:mt-0 md:pr-3">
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
      <div role="cell" className="col-span-full row-start-3 mt-2.5 text-14 text-ink md:col-auto md:row-auto md:mt-0 md:overflow-hidden">
        <span className="xl:hidden max-md:inline md:sr-only">{t.itemCount(o.itemCount)}</span>
        <span className="max-xl:hidden">{o.itemCount}</span>
      </div>
      <div
        role="cell"
        className="col-start-2 row-start-3 mt-2.5 text-right font-display text-15 font-semibold text-ink md:col-auto md:row-auto md:mt-0"
      >
        {formatTaka(o.total)}
        <span aria-hidden="true" className="block font-sans text-13 font-normal text-muted max-md:hidden xl:hidden">
          {t.itemCount(o.itemCount)}
        </span>
      </div>
      <div role="cell" className="col-span-full row-start-4 mt-2 flex flex-wrap items-center gap-2 md:col-auto md:row-auto md:mt-0 md:flex-col md:items-start md:gap-0.5 md:pl-6">
        <span className="text-14 text-ink">{t.methods[o.paymentMethod]}</span>
        <PaymentPill status={o.paymentStatus} />
      </div>
      <div role="cell" className="col-start-2 row-start-1 md:col-auto md:row-auto">
        <OrderPill status={o.status} />
      </div>
      <div role="cell" className="col-span-full row-start-5 mt-2 text-13 text-muted md:col-auto md:row-auto md:mt-0 md:pr-2">
        {/* Two lines in narrow columns, never in the middle of the day or the time. */}
        {formatShortMoment(o.receivedAt)
          .split(", ")
          .map((part, i, all) => (
            <span key={i} className="whitespace-nowrap">
              {part}
              {i < all.length - 1 ? ", " : ""}
            </span>
          ))}
      </div>
      <div role="cell" className="col-start-2 row-start-5 mt-1 flex justify-end md:col-auto md:row-auto md:mt-0 md:pr-[19px]">
        <Link
          href={routes.adminOrder(o.orderNo)}
          aria-label={t.view(o.orderNo)}
          className="relative inline-flex size-[34px] items-center justify-center rounded-md border border-border bg-white text-ink before:absolute before:-inset-[5px] hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Eye size={15} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
