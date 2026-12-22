"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Check, Clock, MapPin, Phone, RotateCcw, Truck, X, type LucideIcon } from "lucide-react";
import { PayOrder } from "@/components/payment/PayOrder";
import { Alert, Button, ButtonLink, CheckoutSteps } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { isApiError } from "@/lib/api";
import type { CardPayment } from "@/lib/api/checkout-types";
import type { Order, OrderDetail, OrderProgress } from "@/lib/api/order-types";
import { getPayment } from "@/lib/card-payment";
import { cn } from "@/lib/cn";
import { formatDay, formatMoment, formatTaka } from "@/lib/format";
import { confirmationToken, getConfirmation } from "@/lib/order";
import { InvoiceButton } from "./InvoiceButton";
import { AddressLines, Card, OrderItems } from "./OrderCards";
import { Timeline, type TimelineItem } from "./Timeline";

const t = en.order;
const JUST_NOW_MS = 5 * 60 * 1000;

type State =
  | { status: "loading" }
  | { status: "missing" }
  /** `placed`: ordered in this tab, so the order exists even though it cannot be shown. */
  | { status: "failed"; placed: boolean }
  | { status: "ready"; detail: OrderDetail; justNow: boolean; open: OpenPayment | null };

/** A card order that is not paid yet, and the key of this browser to pay it. null: it could not be started. */
type OpenPayment = { token: string; payment: CardPayment | null };

/** Asks whether the card payment has arrived, also when a bank sent the customer back to this page. */
async function getOrder(orderNo: string): Promise<{ detail: OrderDetail; open: OpenPayment | null }> {
  const detail = await getConfirmation(orderNo);
  const token = confirmationToken(orderNo);
  if (detail.order.status !== "AWAITING_PAYMENT" || !token) return { detail, open: null };
  try {
    const { order, payment } = await getPayment(orderNo, token);
    // Without a payment it is paid, or Stripe could not be reached.
    if (order.status === "AWAITING_PAYMENT") return { detail, open: { token, payment } };
  } catch (err) {
    if (!isApiError(err) || err.code !== "PAYMENT_EXPIRED") return { detail, open: { token, payment: null } };
  }
  // Paid or cancelled by now.
  return { detail: await getConfirmation(orderNo), open: null };
}

/** Order confirmation, step 3 (PDF 06). It loads in the browser, which holds the key to the order. */
export function Confirmation({ orderNo }: { orderNo: string }) {
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(async () => {
    try {
      const { detail, open } = await getOrder(orderNo);
      const age = Date.now() - new Date(detail.progress.receivedAt).getTime();
      setState({ status: "ready", detail, open, justNow: age < JUST_NOW_MS });
    } catch (err) {
      const missing = isApiError(err) && (err.status === 404 || err.isUnauthorized);
      setState(missing ? { status: "missing" } : { status: "failed", placed: confirmationToken(orderNo) !== null });
    }
  }, [orderNo]);

  useEffect(() => {
    // The state changes only after the answer has arrived.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  if (state.status === "missing") {
    return (
      <Message title={t.notFoundTitle} text={t.notFoundText(orderNo)}>
        <ButtonLink href={routes.trackOrder}>{t.track}</ButtonLink>
        <ButtonLink href={routes.home} variant="outline">
          {t.continueShopping}
        </ButtonLink>
      </Message>
    );
  }
  if (state.status === "failed") {
    return (
      <Message title={state.placed ? t.receivedTitle : t.failedTitle} text={state.placed ? t.failedPlaced(orderNo) : null}>
        <Alert tone="error" className="w-full max-w-[440px] text-left">
          {en.errors.network}
        </Alert>
        <Button
          variant="outline"
          onClick={() => {
            setState({ status: "loading" });
            void load();
          }}
        >
          {en.account.tryAgain}
        </Button>
      </Message>
    );
  }
  if (state.status === "loading") {
    return (
      <p role="status" className="min-h-[60dvh] text-center text-15 text-muted">
        {en.home.loading}
      </p>
    );
  }

  const { order, progress } = state.detail;
  const finished = ["DELIVERED", "CANCELLED", "RETURNED"].includes(order.status);
  return (
    <>
      <CheckoutSteps current={order.status === "AWAITING_PAYMENT" ? 1 : 3} className="mb-5 md:mb-7" />
      <Received order={order} expectedOn={progress.expectedDeliveryOn} />
      {state.open ? (
        <div className="mt-5">
          {state.open.payment ? (
            <PayOrder order={order} payment={state.open.payment} token={state.open.token} onChanged={load} />
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Alert tone="error" className="flex-1">
                {en.payment.notStarted}
              </Alert>
              <Button variant="outline" onClick={() => void load()}>
                {en.account.tryAgain}
              </Button>
            </div>
          )}
        </div>
      ) : null}
      <div className="mt-5 grid gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card title={t.detailsTitle}>
          <Items order={order} />
        </Card>
        <Card title={t.addressTitle}>
          <AddressLines order={order} />
          <h3 className="mt-5 border-t border-border pt-5 text-16 font-bold text-ink">{finished ? t.statusTitle : t.nextTitle}</h3>
          <Timeline items={nextSteps(order, progress, state.justNow)} className="mt-4" />
        </Card>
      </div>
      <div className="mt-6 flex flex-col justify-center gap-3 md:flex-row">
        <ButtonLink
          href={routes.trackOrderNo(order.orderNo)}
          size="lg"
          iconStart={<MapPin size={16} strokeWidth={2} aria-hidden="true" />}
          className="md:px-7"
        >
          {t.track}
        </ButtonLink>
        <ButtonLink href={routes.home} size="lg" variant="outline" className="md:px-7">
          {t.continueShopping}
        </ButtonLink>
        <InvoiceButton order={order} variant="text" size="lg" className="md:px-7" />
      </div>
    </>
  );
}

const heads: Partial<Record<Order["status"], { title: string; icon: LucideIcon; disc: string }>> = {
  AWAITING_PAYMENT: { title: t.awaitingTitle, icon: Clock, disc: "bg-orange text-ink ring-peach-50" },
  CANCELLED: { title: t.cancelledTitle, icon: X, disc: "bg-red text-white ring-error-bg" },
  RETURNED: { title: t.returnedTitle, icon: RotateCcw, disc: "bg-muted text-white ring-sand" },
};
const received = { title: t.receivedTitle, icon: Check, disc: "bg-primary text-white ring-green-50" };

function Received({ order, expectedOn }: { order: Order; expectedOn: string | null }) {
  const { title, icon: Icon, disc } = heads[order.status] ?? received;
  const notPaid =
    order.status === "CANCELLED" && order.paymentMethod === "CARD" && ["UNPAID", "FAILED"].includes(order.paymentStatus);
  const chip = "inline-flex min-h-[34px] items-center rounded-pill border border-border-strong bg-white px-3.5 py-1 text-14 text-ink";
  return (
    <section className="flex flex-col items-center rounded-card border border-border bg-white px-4 pt-9 pb-7 text-center md:px-6 md:pb-9">
      <span className={cn("inline-flex size-[84px] items-center justify-center rounded-pill ring-10", disc)}>
        <Icon size={26} strokeWidth={2} aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-22 font-bold text-ink md:text-28">{title}</h1>
      {order.status === "PENDING" ? <p className="mt-2 text-16 text-muted">{t.receivedText}</p> : null}
      {notPaid ? <p className="mt-2 text-16 text-muted">{t.cancelledNotPaid}</p> : null}
      <ul className="mt-5 flex flex-wrap justify-center gap-2.5">
        <li className={chip}>
          {t.number}&nbsp;<strong className="font-semibold">#{order.orderNo}</strong>
        </li>
        <li className={chip}>{t.payment(t.methods[order.paymentMethod])}</li>
        {expectedOn ? <li className={chip}>{t.expected(formatDay(expectedOn))}</li> : null}
      </ul>
    </section>
  );
}

function Items({ order }: { order: Order }) {
  const row = "flex items-center justify-between gap-4 text-15";
  return (
    <>
      <OrderItems items={order.items} />
      <dl className="mt-3.5 flex flex-col gap-3.5 text-ink">
        {order.discount > 0 ? (
          <div className={row}>
            <dt>{t.discount(order.couponCode)}</dt>
            <dd className="shrink-0 text-rust">− {formatTaka(order.discount)}</dd>
          </div>
        ) : null}
        <div className={row}>
          <dt>{en.cart.delivery}</dt>
          <dd>{formatTaka(order.deliveryCharge)}</dd>
        </div>
        <div className={cn(row, "border-t border-dashed border-line pt-3.5 font-bold")}>
          <dt className="text-18">{en.checkout.grandTotal}</dt>
          <dd className="font-display text-20 text-green-800">{formatTaka(order.total)}</dd>
        </div>
      </dl>
    </>
  );
}

/** "What happens next" shows three steps of the order (PDF 06), and how it ended if it was stopped. */
function nextSteps(order: Order, progress: OrderProgress, justNow: boolean): TimelineItem[] {
  const items: TimelineItem[] = [];
  for (const { step, state, at } of progress.timeline) {
    const time = at && formatMoment(at);
    const item = { key: step, state };
    if (step === "PLACED") {
      const waiting = order.status === "AWAITING_PAYMENT";
      items.push({
        ...item,
        icon: waiting ? Clock : Check,
        title: waiting ? t.steps.payment : t.steps.placed,
        text: justNow && at ? t.steps.justNow : time,
      });
    } else if (step === "CONFIRMED") {
      items.push({ ...item, icon: Phone, title: t.steps.confirmed, text: state === "CURRENT" ? t.steps.withinHour : time });
    } else if (step === "DELIVERED") {
      // Without a date (pre-order) there is nothing to promise.
      const within = progress.expectedDeliveryOn ? t.steps.within(order.zone.etaEn) : null;
      items.push({ ...item, icon: Truck, title: t.steps.delivered, text: state === "DONE" ? time : within });
    } else if (step === "CANCELLED" || step === "RETURNED") {
      items.push({
        ...item,
        icon: step === "CANCELLED" ? X : RotateCcw,
        ended: step === "CANCELLED" ? "cancelled" : "returned",
        title: step === "CANCELLED" ? t.steps.cancelled : t.steps.returned,
        text: time,
      });
    }
  }
  return items;
}

function Message({ title, text, children }: { title: string; text: string | null; children: ReactNode }) {
  return (
    <section className="flex flex-col items-center gap-4 rounded-card border border-border bg-white px-4 py-10 text-center">
      <h1 className="text-22 font-bold text-ink md:text-28">{title}</h1>
      {text ? <p className="max-w-[480px] text-16 text-muted">{text}</p> : null}
      <div className="flex w-full flex-wrap items-center justify-center gap-3">{children}</div>
    </section>
  );
}
