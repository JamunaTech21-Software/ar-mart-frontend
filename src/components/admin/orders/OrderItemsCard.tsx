import Image from "next/image";
import { OrderPill } from "@/components/order/OrderCards";
import { en } from "@/i18n/en";
import type { AdminOrderPage } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/format";
import { AdminCard } from "../AdminCard";

const t = en.admin.order;
/** Columns of PDF 14; phones show each product as a block. */
const columns = "md:grid md:grid-cols-[minmax(0,1fr)_104px_72px_52px_84px] md:items-center";

/** "Items (4)" with the products and the totals (PDF 14). */
export function OrderItemsCard({ page }: { page: AdminOrderPage }) {
  const { order, payment } = page;
  return (
    <AdminCard title={t.items(page.unitCount)} action={<OrderPill status={order.status} />}>
      <div role="table" aria-label={t.items(page.unitCount)}>
        <div role="rowgroup" className="max-md:sr-only">
          <div
            role="row"
            className={cn(columns, "h-[41px] border-b border-border bg-sand px-4 text-12 font-semibold tracking-[0.06em] text-muted uppercase md:px-5")}
          >
            <span role="columnheader">{t.columns.product}</span>
            <span role="columnheader">{t.columns.sku}</span>
            <span role="columnheader" className="text-right">
              {t.columns.price}
            </span>
            <span role="columnheader" className="text-right">
              {t.columns.qty}
            </span>
            <span role="columnheader" className="text-right">
              {t.columns.total}
            </span>
          </div>
        </div>
        <div role="rowgroup">
          {order.items.map((item) => (
            <div
              role="row"
              key={item.sku}
              className={cn(columns, "grid grid-cols-[1fr_auto] gap-x-3 border-b border-border px-4 py-3 md:min-h-[69px] md:gap-x-0 md:px-5 md:py-2")}
            >
              <div role="cell" className="col-span-full flex min-w-0 items-center gap-3 md:col-auto md:pr-3">
                <span className="relative size-11 shrink-0 overflow-hidden rounded-md border border-border bg-sand">
                  {item.imageUrl ? <Image src={item.imageUrl} alt="" fill sizes="44px" className="object-cover" /> : null}
                </span>
                <span className="min-w-0 break-words">
                  <span className="block text-15 leading-5 font-semibold text-ink">{item.nameBn}</span>
                  <span className="block text-13 leading-5 text-muted">
                    {item.nameEn} · {item.variantLabelEn}
                    {item.isPreorder ? <span className="text-rust"> · {en.badge.preOrder}</span> : null}
                  </span>
                </span>
              </div>
              <div role="cell" className="mt-2 pl-14 text-13 text-muted md:mt-0 md:pl-0 md:text-14">
                {item.sku}
              </div>
              <div role="cell" className="col-start-1 row-start-3 pl-14 text-14 text-ink md:col-auto md:row-auto md:pl-0 md:text-right md:font-display md:text-15 md:font-semibold">
                <span className="md:hidden">{t.priceTimes(formatTaka(item.unitPrice), item.quantity)}</span>
                <span className="max-md:hidden">{formatTaka(item.unitPrice)}</span>
              </div>
              <div role="cell" className="font-display text-15 font-semibold text-ink max-md:sr-only md:text-right">
                {item.quantity}
              </div>
              <div role="cell" className="col-start-2 row-start-2 row-span-2 self-center text-right font-display text-15 font-semibold text-ink md:col-auto md:row-auto">
                {formatTaka(item.lineTotal)}
              </div>
            </div>
          ))}
        </div>
      </div>

      <dl className="ml-auto flex max-w-[450px] flex-col gap-2.5 px-4 pt-5 pb-5 text-15 md:px-5 md:pt-6">
        <Line label={t.subtotal} value={formatTaka(order.subtotal)} />
        {order.discount > 0 ? (
          <Line
            label={order.couponCode ? t.coupon(order.couponCode) : t.discount}
            value={`− ${formatTaka(order.discount)}`}
            valueClass="text-rust"
          />
        ) : null}
        <Line label={t.delivery(order.zone.nameEn)} value={formatTaka(order.deliveryCharge)} />
        <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-dashed border-border-strong pt-3.5">
          <dt className="text-18 font-bold text-ink">{t.total}</dt>
          <dd className="font-display text-22 font-bold text-primary">{formatTaka(order.total)}</dd>
        </div>
        <Line label={t.paid} value={t.paidHow(formatTaka(payment.paid), en.admin.orders.methods[order.paymentMethod])} />
      </dl>
    </AdminCard>
  );
}

function Line({ label, value, valueClass }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-ink">{label}</dt>
      <dd className={cn("text-right whitespace-nowrap text-ink", valueClass)}>{value}</dd>
    </div>
  );
}
