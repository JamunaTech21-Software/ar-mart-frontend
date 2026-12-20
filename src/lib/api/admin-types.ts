import type { OrderStatusCode } from "./order-types";

/** Areas of the admin panel. Only the owner has "settings" and "staff" (AM-84). */
export type AdminPermission =
  | "dashboard"
  | "reports"
  | "orders"
  | "customers"
  | "coupons"
  | "products"
  | "categories"
  | "inventory"
  | "banners"
  | "content"
  | "settings"
  | "staff";

export type AdminRole = "OWNER" | "STORE_MANAGER";

/** A staff account in Settings (AM-92). Accounts are never deleted, only switched off. */
export type Staff = {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: AdminRole;
  isActive: boolean;
  /** false: invited, has not chosen a password yet. */
  hasPassword: boolean;
  isYou: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

/** Shown only once: the API does not send it again, and no email goes out. */
export type StaffPasswordLink = { url: string; expiresAt: string };

/** The signed-in staff member (GET /admin/me, /admin/auth/verify and /admin/auth/refresh). */
export type AdminMe = {
  id: number;
  name: string;
  email: string;
  role: AdminRole;
  permissions: AdminPermission[];
};

/** GET /admin/counts (AM-88). */
export type AdminCounts = { pendingOrders: number; unreadNotifications: number };

type NamedProduct = { productId: number; nameBn: string; nameEn: string };

/** GET /admin/notifications, newest first (AM-88). Exactly one of order, stock and review is set. */
export type AdminNotification = {
  id: number;
  type: "NEW_ORDER" | "LOW_STOCK" | "OUT_OF_STOCK" | "NEW_REVIEW";
  isRead: boolean;
  createdAt: string;
  order: { orderNo: string; customerName: string; total: number } | null;
  /** `left`: units left at that moment. */
  stock: (NamedProduct & { labelBn: string; labelEn: string; sku: string; left: number }) | null;
  review: (NamedProduct & { id: number; rating: number; authorName: string }) | null;
};

/** GET /admin/search: at most 5 of each, best match first (AM-89). */
export type AdminSearchResult = {
  orders: {
    orderNo: string;
    customerName: string;
    phone: string;
    total: number;
    status: OrderStatusCode;
    createdAt: string;
  }[];
  products: {
    id: number;
    nameBn: string;
    nameEn: string;
    /** Of the size that was searched for, else of the default size. */
    sku: string | null;
    imageUrl: string | null;
    status: "DRAFT" | "PUBLISHED";
  }[];
  customers: { id: number; name: string; phone: string | null; email: string | null }[];
};

/** Answer to the password step: a code was sent by SMS, nobody is signed in yet (AM-83). */
export type AdminChallenge = {
  challengeId: string;
  /** "017•••••678" */
  phoneHint: string;
  expiresAt: string;
  resendAt: string;
};
