/** The cart (AM-54). Prices in Taka, worked out again by the API in every answer. */
export type CartLine = {
  id: number;
  quantity: number;
  /** Highest the quantity may go; 0 when it cannot be bought now. */
  maxQuantity: number;
  product: { id: number; slug: string; nameBn: string; nameEn: string; imageUrl: string | null };
  variant: { id: number; sku: string; labelBn: string; labelEn: string };
  unitPrice: number;
  compareAtPrice: number | null;
  lineTotal: number;
  onFlashSale: boolean;
  isPreorder: boolean;
  stockStatus: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
  /** Set when the stock is low. */
  stockLeft: number | null;
  /** QUANTITY_REDUCED is sent only once, in the answer that lowered the quantity. */
  issue: "OUT_OF_STOCK" | "QUANTITY_REDUCED" | "UNAVAILABLE" | null;
};

export type CartSummary = {
  subtotal: number;
  discount: number;
  /** null until the address is known. */
  deliveryCharge: number | null;
  total: number;
  freeDelivery: { threshold: number; remaining: number; progressPercent: number; reached: boolean } | null;
  minimumOrder: { amount: number; met: boolean; remaining: number };
  canCheckout: boolean;
};

export type Cart = {
  items: CartLine[];
  /** Number of lines, for the badges. */
  itemCount: number;
  summary: CartSummary;
  coupon: { code: string; labelBn: string; labelEn: string; discount: number; freeDelivery: boolean } | null;
  /** The coupon stopped working and was taken off. Sent only once. */
  couponRemoved: { code: string; reason: string } | null;
};
