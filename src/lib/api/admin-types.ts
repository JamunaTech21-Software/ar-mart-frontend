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

/** The signed-in staff member (GET /admin/me, /admin/auth/verify and /admin/auth/refresh). */
export type AdminMe = {
  id: number;
  name: string;
  email: string;
  role: "OWNER" | "STORE_MANAGER";
  permissions: AdminPermission[];
};

/** GET /admin/counts (AM-88). */
export type AdminCounts = { pendingOrders: number; unreadNotifications: number };

/** Answer to the password step: a code was sent by SMS, nobody is signed in yet (AM-83). */
export type AdminChallenge = {
  challengeId: string;
  /** "017•••••678" */
  phoneHint: string;
  expiresAt: string;
  resendAt: string;
};
