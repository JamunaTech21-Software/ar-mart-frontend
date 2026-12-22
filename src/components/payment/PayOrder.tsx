"use client";

import { useRef, useState, type FormEvent } from "react";
import { Lock } from "lucide-react";
import { Card } from "@/components/order/OrderCards";
import { Alert, Button } from "@/components/ui";
import { en } from "@/i18n/en";
import { isApiError, userMessage } from "@/lib/api";
import type { CardPayment } from "@/lib/api/checkout-types";
import type { Order } from "@/lib/api/order-types";
import { getPayment, paymentFailure, reportPaid } from "@/lib/card-payment";
import { formatMoment, formatTaka } from "@/lib/format";
import { CardFields, type CardForm } from "./CardFields";

const t = en.payment;

type PayOrderProps = {
  order: Order;
  payment: CardPayment;
  token: string;
  /** The order is paid, or it was cancelled meanwhile: load it again. */
  onChanged: () => Promise<void>;
};

/** Pays an order that was placed but not paid, on the confirmation page (AM-64; not in the PDF). */
export function PayOrder({ order, payment, token, onChanged }: PayOrderProps) {
  const { orderNo } = order;
  const card = useRef<CardForm>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(() => paymentFailure(orderNo));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const wrong = card.current ? await card.current.check() : t.notReady;
      if (wrong) return setError(wrong);
      // The first attempt may have worked after all.
      const { order: now, payment: open } = await getPayment(orderNo, token);
      if (!open && now.status === "AWAITING_PAYMENT") return setError(t.notStarted);
      const failure = open && ((await card.current?.pay(orderNo, open.clientSecret)) ?? null);
      if (failure) return setError(failure);
      if (open) await reportPaid(orderNo, token);
      await onChanged();
    } catch (err) {
      if (isApiError(err) && err.code === "PAYMENT_EXPIRED") return await onChanged();
      setError(userMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title={t.title}>
      <form onSubmit={submit} noValidate aria-busy={busy} className="mt-4">
        {error ? (
          <Alert tone="error" className="mb-4">
            {error}
          </Alert>
        ) : null}
        <CardFields publishableKey={payment.publishableKey} amount={order.total} ref={card} />
        <Button
          type="submit"
          size="lg"
          fullWidth
          aria-disabled={busy}
          iconStart={<Lock size={16} strokeWidth={2} aria-hidden="true" />}
          className="mt-5"
        >
          {busy ? en.auth.busy : t.pay(formatTaka(order.total))}
        </Button>
        <p className="mt-3 text-center text-14 text-muted">{t.payBefore(formatMoment(payment.expiresAt))}</p>
      </form>
    </Card>
  );
}
