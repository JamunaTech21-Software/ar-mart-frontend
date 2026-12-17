import type { Address } from "./address-types";
import type { Cart } from "./cart-types";
import type { PaymentMethod } from "./checkout-types";

export type OrderStatusCode =
  | "AWAITING_PAYMENT"
  | "PENDING"
  | "CONFIRMED"
  | "PACKED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED";

export type PaymentStatus = "UNPAID" | "PAID" | "FAILED" | "REFUNDED";

/** A product as it was ordered. */
export type OrderItem = {
  productId: number | null;
  variantId: number | null;
  nameBn: string;
  nameEn: string;
  variantLabelBn: string;
  variantLabelEn: string;
  sku: string;
  imageUrl: string | null;
  unitPrice: number;
  compareAtPrice: number | null;
  quantity: number;
  lineTotal: number;
  isPreorder: boolean;
};

export type Order = {
  orderNo: string;
  status: OrderStatusCode;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  createdAt: string;
  name: string;
  phone: string;
  email: string | null;
  address: Pick<Address, "addressLine" | "thana" | "district" | "division">;
  zone: { nameBn: string; nameEn: string; etaBn: string; etaEn: string };
  items: OrderItem[];
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  total: number;
  couponCode: string | null;
  note: string | null;
};

export type TimelineStep = {
  step: "PLACED" | "CONFIRMED" | "PACKED" | "SHIPPED" | "DELIVERED" | "CANCELLED" | "RETURNED";
  state: "DONE" | "CURRENT" | "UPCOMING";
  /** null: not reached yet, or skipped. */
  at: string | null;
};

/** Where the order is; the same for the confirmation, tracking and "My orders" (AM-66, 67, 68). */
export type OrderProgress = {
  receivedAt: string;
  /** Date in Bangladesh, e.g. "2026-12-11"; null when there is nothing to expect. */
  expectedDeliveryOn: string | null;
  courier: { name: string | null; trackingCode: string | null } | null;
  timeline: TimelineStep[];
};

export type OrderDetail = { order: Order; progress: OrderProgress };

/** Tabs of "My orders" (PDF 09); cancelled also has returned orders. */
export const orderFilters = ["all", "ongoing", "completed", "cancelled"] as const;
export type OrderFilter = (typeof orderFilters)[number];

/** A row of "My orders" (GET /me/orders, AM-68). */
export type OrderListItem = Pick<
  Order,
  "orderNo" | "status" | "paymentStatus" | "paymentMethod" | "createdAt" | "total"
> & { itemCount: number };

/** GET /me/orders/stats (AM-69). */
export type OrderStats = { totalOrders: number; ongoingOrders: number; totalSaved: number };

export type ReorderProblem = {
  nameBn: string;
  nameEn: string;
  variantLabelBn: string;
  variantLabelEn: string;
  reason: "UNAVAILABLE" | "OUT_OF_STOCK" | "CART_FULL" | "QUANTITY_REDUCED";
  /** How many are in the cart now. */
  quantity: number;
};

/** POST /me/orders/{orderNo}/reorder (AM-68). */
export type Reorder = { addedCount: number; problems: ReorderProblem[]; cart: Cart };

/** POST /orders/track (AM-67): open to everyone, so without name, phone, address and note. */
export type TrackedOrder = {
  order: Pick<
    Order,
    | "orderNo"
    | "status"
    | "paymentStatus"
    | "paymentMethod"
    | "createdAt"
    | "items"
    | "subtotal"
    | "discount"
    | "deliveryCharge"
    | "total"
  >;
  progress: OrderProgress;
};
