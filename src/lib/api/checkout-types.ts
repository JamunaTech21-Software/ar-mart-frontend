import type { Cart } from "./cart-types";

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
};

/** GET /checkout/quote: the cart with the delivery charge for one thana. */
export type CheckoutQuote = { zone: DeliveryZone; cart: Cart };

/** POST /checkout (AM-57); only the parts used so far. */
export type PlacedOrder = {
  order: { orderNo: string };
  /** Opens the confirmation in this browser (Phase 4). */
  confirmationToken: string;
};
