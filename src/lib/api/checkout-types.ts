import type { Cart } from "./cart-types";
import type { OrderStatusCode } from "./order-types";

export type DeliveryZone = {
  id: number;
  nameBn: string;
  nameEn: string;
  coversBn: string;
  coversEn: string;
  charge: number;
  etaBn: string;
  etaEn: string;
};

export type PaymentMethod = "COD" | "CARD" | "BKASH" | "NAGAD";

/** GET /checkout/options (AM-60). */
export type CheckoutOptions = {
  /** The address decides which one applies. */
  zones: DeliveryZone[];
  paymentMethods: {
    method: PaymentMethod;
    nameBn: string;
    nameEn: string;
    descriptionBn: string;
    descriptionEn: string;
    /** false: "coming soon", cannot be chosen. */
    available: boolean;
  }[];
  freeDeliveryOver: number | null;
  minimumOrder: number;
  /** For the card fields of Stripe; null while Card is not available. */
  stripePublishableKey: string | null;
};

/** GET /checkout/quote: the cart with the delivery charge for one thana. */
export type CheckoutQuote = { zone: DeliveryZone; cart: Cart };

/** What the browser needs to pay an order by card (AM-59). */
export type CardPayment = {
  clientSecret: string;
  publishableKey: string;
  /** Not paid by then: the order is cancelled. */
  expiresAt: string;
};

type PaidOrder = { orderNo: string; status: OrderStatusCode };

/** POST /orders/{orderNo}/payment; `payment: null`: nothing left to pay. */
export type OrderPayment = { order: PaidOrder; payment: CardPayment | null };

/** POST /checkout (AM-57); only the parts used so far. */
export type PlacedOrder = {
  order: PaidOrder;
  /** Card orders. null with status AWAITING_PAYMENT: Stripe could not be reached. */
  payment: CardPayment | null;
  /** Opens the confirmation in this browser. */
  confirmationToken: string;
};
