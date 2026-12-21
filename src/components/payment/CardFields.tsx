"use client";

import { useEffect, useImperativeHandle, useState, type Ref } from "react";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import type { Appearance, Stripe, StripeElementsOptions } from "@stripe/stripe-js";
import { Alert, Button } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { getStripe } from "@/lib/card-payment";

const t = en.payment;
/** After this the customer is told; the fields still appear if Stripe answers later. */
const LOAD_TIMEOUT_MS = 20_000;

export type CardForm = {
  /** Checks what was typed. The message, or null when it is complete. Always before `pay`. */
  check: () => Promise<string | null>;
  /** Pays the order; Stripe opens the bank's question (3-D Secure) itself. The message, or null when it worked. */
  pay: (orderNo: string, clientSecret: string) => Promise<string | null>;
};

type CardFieldsProps = {
  publishableKey: string;
  /** Total in Taka. */
  amount: number;
  /** null until the fields can be used. */
  ref: Ref<CardForm>;
};

/** Card number, date and code (AM-64). Not in the PDF: Stripe's fields, made to look like PDF 24. */
export function CardFields({ publishableKey, amount, ref }: CardFieldsProps) {
  const [stripe, setStripe] = useState<Stripe | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let gone = false;
    const timer = setTimeout(() => setFailed(true), LOAD_TIMEOUT_MS);
    getStripe(publishableKey).then(
      (ready) => {
        clearTimeout(timer);
        if (gone) return;
        setStripe(ready);
        setFailed(false);
      },
      () => {
        if (!gone) setFailed(true);
      },
    );
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [publishableKey, attempt]);

  if (failed) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Alert tone="error" className="flex-1">
          {t.notLoaded}
        </Alert>
        <Button
          variant="outline"
          onClick={() => {
            setStripe(null);
            setFailed(false);
            setAttempt(attempt + 1);
          }}
        >
          {en.account.tryAgain}
        </Button>
      </div>
    );
  }
  if (!stripe) {
    return (
      <p role="status" className="text-15 text-muted">
        {en.home.loading}
      </p>
    );
  }
  const options: StripeElementsOptions = {
    mode: "payment",
    currency: "bdt",
    amount: Math.round(amount * 100),
    allowedPaymentMethodTypes: ["card"],
    locale: "en",
    appearance: appearance(),
    fonts: [{ cssSrc: "https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600&display=swap" }],
  };
  return (
    <Elements stripe={stripe} options={options}>
      <Fields ref={ref} onFailed={() => setFailed(true)} />
    </Elements>
  );
}

function Fields({ ref, onFailed }: { ref: Ref<CardForm>; onFailed: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);

  useImperativeHandle(ref, () => ({
    async check() {
      if (!stripe || !elements || !ready) return t.notReady;
      const { error } = await elements.submit();
      return error ? (error.message ?? t.failed) : null;
    },
    async pay(orderNo, clientSecret) {
      if (!stripe || !elements) return t.failed;
      try {
        const { error } = await stripe.confirmPayment({
          elements,
          clientSecret,
          // Only for a bank that does not work inside the page.
          confirmParams: { return_url: new URL(routes.confirmation(orderNo), window.location.origin).toString() },
          redirect: "if_required",
        });
        // Paid already, for example in another tab.
        if (!error || error.payment_intent?.status === "succeeded") return null;
        return error.message ?? t.failed;
      } catch {
        return t.failed;
      }
    },
  }));

  return (
    <PaymentElement
      options={{ layout: "tabs", wallets: { applePay: "never", googlePay: "never", link: "never" } }}
      onReady={() => setReady(true)}
      onLoadError={onFailed}
    />
  );
}

/** Stripe draws the fields in a frame of its own, where the shop's styles do not reach: it gets the tokens. */
function appearance(): Appearance {
  const styles = getComputedStyle(document.documentElement);
  const token = (name: string) => styles.getPropertyValue(`--${name}`).trim();
  return {
    theme: "stripe",
    variables: {
      fontFamily: '"Hind Siliguri", sans-serif',
      fontSizeBase: "16px",
      colorPrimary: token("color-primary"),
      colorText: token("color-ink"),
      colorTextPlaceholder: token("color-subtle"),
      colorDanger: token("color-error"),
      colorBackground: token("color-white"),
      borderRadius: token("radius-md"),
      gridRowSpacing: "16px",
      gridColumnSpacing: "16px",
    },
    rules: {
      ".Label": { fontSize: "15px", fontWeight: "600", lineHeight: "23px", marginBottom: "8px" },
      ".Input": {
        border: `1px solid ${token("color-border-strong")}`,
        boxShadow: "none",
        fontSize: "15px",
        lineHeight: "20px",
        padding: "12px 14px",
      },
      ".Input:focus": { border: `1px solid ${token("color-primary")}`, boxShadow: "none", outline: "none" },
      ".Input--invalid": { border: `1px solid ${token("color-error")}`, boxShadow: "none" },
      ".Error": { fontSize: "13px", marginTop: "6px" },
    },
  };
}
