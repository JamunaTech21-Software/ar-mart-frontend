import type { Stripe } from "@stripe/stripe-js";
import { loadStripe } from "@stripe/stripe-js/pure";
import { api } from "@/lib/api";
import type { OrderPayment } from "@/lib/api/checkout-types";

/* Card payments with Stripe (AM-64). Card details go from Stripe's own fields to Stripe, never through the shop. */

const loaded = new Map<string, Promise<Stripe>>();

/** Stripe's script, only once somebody chooses to pay by card. A failed attempt can be repeated. */
export function getStripe(publishableKey: string): Promise<Stripe> {
  const known = loaded.get(publishableKey);
  if (known) return known;
  const loading = loadStripe(publishableKey).then((stripe) => {
    if (!stripe) throw new Error("Stripe is only available in the browser");
    return stripe;
  });
  loaded.set(publishableKey, loading);
  loading.catch(() => loaded.delete(publishableKey));
  return loading;
}

/** What is left to pay; `payment: null` means it is paid. The same payment every time, so nobody pays twice. */
export async function getPayment(orderNo: string, token: string): Promise<OrderPayment> {
  const path = `/orders/${encodeURIComponent(orderNo)}/payment`;
  const { data } = await api.post<OrderPayment>(path, { confirmationToken: token });
  return data;
}

const CHECKS = 4;
const WAIT_MS = 1500;

/**
 * Stripe has accepted the card: tells the API, which asks Stripe itself. Some banks need a moment. Never
 * throws: the confirmation page asks again.
 */
export async function reportPaid(orderNo: string, token: string): Promise<void> {
  for (let check = 1; check <= CHECKS; check++) {
    try {
      if ((await getPayment(orderNo, token)).order.status !== "AWAITING_PAYMENT") return;
    } catch {
      return;
    }
    if (check < CHECKS) await new Promise((done) => setTimeout(done, WAIT_MS));
  }
}

/** Why the first attempt failed, for the page where the customer can try again. */
const failures = new Map<string, string>();
export const keepFailure = (orderNo: string, message: string) => void failures.set(orderNo, message);
export const paymentFailure = (orderNo: string): string | null => failures.get(orderNo) ?? null;
