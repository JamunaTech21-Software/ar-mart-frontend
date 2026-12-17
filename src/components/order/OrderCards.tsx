import type { ReactNode } from "react";
import { Check, Clock, House, Package, Phone, RotateCcw, Truck, X } from "lucide-react";
import { StatusPill, type OrderStatus } from "@/components/ui";
import { en } from "@/i18n/en";
import { addressText } from "@/lib/addresses";
import type { Order, OrderItem, OrderProgress, OrderStatusCode, TrackedOrder } from "@/lib/api/order-types";
import { cn } from "@/lib/cn";
import { formatDay, formatLongDate, formatMoment, formatTaka } from "@/lib/format";
import { ProductLine } from "./ProductLine";
import { Timeline, type TimelineItem } from "./Timeline";

/* Cards of an order, for the confirmation (PDF 06), tracking (PDF 07) and "My orders". */

const t = en.order;

export function Card({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-card border border-border bg-white p-4 md:p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-18 font-bold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Who receives the order, and where (PDF 06). */
export function AddressLines({ order }: { order: Pick<Order, "name" | "phone" | "address"> }) {
  return (
    <address className="mt-4 flex flex-col gap-0.5 text-15 text-ink not-italic wrap-break-word">
      <strong className="font-semibold">{order.name}</strong>
      <span>
        {en.common.phonePrefix} {order.phone}
      </span>
      <span>{addressText(order.address)}</span>
    </address>
  );
}

export function OrderItems({ items }: { items: readonly OrderItem[] }) {
  return (
    <ul className="mt-2">
      {items.map((item) => (
        <ProductLine
          key={item.sku}
          name={item.nameEn}
          variant={item.variantLabelEn}
          quantity={item.quantity}
          imageUrl={item.imageUrl}
          total={item.lineTotal}
          note={item.isPreorder ? en.badge.preOrder : null}
        />
      ))}
    </ul>
  );
}

/** PDF 23 has six pills; the two other statuses use the colours of the nearest one. */
const pills: Record<OrderStatusCode, { status: OrderStatus; label?: string }> = {
  AWAITING_PAYMENT: { status: "pending", label: t.status.awaitingPayment },
  PENDING: { status: "pending" },
  CONFIRMED: { status: "confirmed" },
  PACKED: { status: "confirmed", label: t.status.packed },
  SHIPPED: { status: "shipped", label: t.status.onTheWay },
  DELIVERED: { status: "delivered" },
  CANCELLED: { status: "cancelled" },
  RETURNED: { status: "returned" },
};

export function OrderPill({ status, className }: { status: OrderStatusCode; className?: string }) {
  return <StatusPill {...pills[status]} className={className} />;
}

/** Order number, date, status and every step with its time (PDF 07). */
export function TimelineCard({
  order,
  progress,
  titleId,
  heading: Heading = "h2",
}: TrackedOrder & { titleId?: string; heading?: "h1" | "h2" }) {
  return (
    <section className="min-w-0 rounded-card border border-border bg-white p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <Heading id={titleId} tabIndex={-1} className="scroll-mt-32 text-18 font-bold text-ink outline-none">
            {t.title(order.orderNo)}
          </Heading>
          <p className="mt-0.5 text-14 text-muted">{t.date(formatLongDate(order.createdAt))}</p>
        </div>
        <OrderPill status={order.status} />
      </div>
      <Timeline items={allSteps(order.status, progress)} className="mt-5" />
    </section>
  );
}

function allSteps(status: OrderStatusCode, { timeline, courier, expectedDeliveryOn }: OrderProgress): TimelineItem[] {
  return timeline.map(({ step, state, at }): TimelineItem => {
    const item = { key: step, state, text: at && formatMoment(at) };
    switch (step) {
      case "PLACED":
        return status === "AWAITING_PAYMENT"
          ? { ...item, icon: Clock, title: t.steps.payment }
          : { ...item, icon: Check, title: t.steps.placed };
      case "CONFIRMED":
        return { ...item, icon: Phone, title: t.steps.confirmedDone };
      case "PACKED":
        return { ...item, icon: Package, title: t.steps.packed };
      case "SHIPPED": {
        const parcel = [
          courier?.name ? t.courier(courier.name) : null,
          courier?.trackingCode ? t.trackingCode(courier.trackingCode) : null,
        ].filter(Boolean);
        return {
          ...item,
          icon: Truck,
          title: at ? t.steps.onTheWay : t.steps.shipped,
          text: parcel.join(" · ") || item.text,
        };
      }
      case "DELIVERED":
        return {
          ...item,
          icon: House,
          title: t.steps.deliveredDone,
          text: item.text ?? (expectedDeliveryOn ? t.expectedOn(formatDay(expectedDeliveryOn)) : null),
        };
      case "CANCELLED":
        return { ...item, icon: X, title: t.steps.cancelled, ended: "cancelled" };
      case "RETURNED":
        return { ...item, icon: RotateCcw, title: t.steps.returned, ended: "returned" };
    }
  });
}

/** Products and the total with how it is paid (PDF 07). */
export function ItemsCard({ order, action }: Pick<TrackedOrder, "order"> & { action?: ReactNode }) {
  const row = "flex items-start justify-between gap-4";
  return (
    <Card title={t.itemsTitle} action={action}>
      <OrderItems items={order.items} />
      <dl className="mt-2.5 text-ink">
        {order.discount > 0 ? (
          <div className={cn(row, "mb-3.5 pt-1 text-15")}>
            <dt>{t.discount(null)}</dt>
            <dd className="shrink-0 text-rust">− {formatTaka(order.discount)}</dd>
          </div>
        ) : null}
        <div className={cn(row, "border-t border-dashed border-line pt-3.5 font-bold")}>
          <dt className="text-18">{t.total(paidHow(order))}</dt>
          <dd className="shrink-0 font-display text-20 text-green-800">{formatTaka(order.total)}</dd>
        </div>
      </dl>
    </Card>
  );
}

function paidHow({ status, paymentStatus, paymentMethod }: TrackedOrder["order"]): string | null {
  if (paymentStatus === "PAID") return t.paid[paymentMethod];
  if (paymentStatus === "REFUNDED") return t.refunded;
  // Nobody has to pay for an order that was stopped.
  if (status === "CANCELLED" || status === "RETURNED") return null;
  return paymentMethod === "COD" ? t.methods.COD : t.notPaid;
}
