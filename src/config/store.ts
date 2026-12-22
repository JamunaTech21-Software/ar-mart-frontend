import { en } from "@/i18n/en";

/*
 * Site routes and the few shell items the API does not provide.
 * Categories and contact details come from the API (src/lib/data/shell.ts).
 */

export const routes = {
  home: "/",
  search: "/search",
  cart: "/cart",
  checkout: "/checkout",
  confirmation: (orderNo: string) => `/order/${encodeURIComponent(orderNo)}/confirmation`,
  terms: "/terms",
  returns: "/returns",
  trackOrder: "/track-order",
  /** Fills in the order number; the phone number never goes into the address (AM-73). */
  trackOrderNo: (orderNo: string) => `/track-order?order=${encodeURIComponent(orderNo)}`,
  account: "/account",
  login: "/account/login",
  forgotPassword: "/account/forgot-password",
  /** The address the API puts in the reset email (AM-42). */
  resetPassword: "/account/reset-password",
  orders: "/account/orders",
  order: (orderNo: string) => `/account/orders/${encodeURIComponent(orderNo)}`,
  addresses: "/account/addresses",
  newAddress: "/account/addresses?new=1",
  editAddress: (id: number) => `/account/addresses?edit=${id}`,
  profile: "/account/profile",
  wishlist: "/account/wishlist",
  /** "Offer zone" is a link, not a category (AM-23 note). */
  offers: "/offers",
  /** "View all" of the best sellers: every product, most popular first. */
  popular: "/search?sort=popular",
  combos: "/category/combo-offers",
  category: (slug: string) => `/category/${slug}`,
  product: (slug: string) => `/product/${slug}`,
  admin: "/admin",
  adminReports: "/admin/reports",
  adminOrders: "/admin/orders",
  adminOrderNew: "/admin/orders/new",
  adminOrder: (orderNo: string) => `/admin/orders/${encodeURIComponent(orderNo)}`,
  adminCustomers: "/admin/customers",
  adminCustomer: (phone: string) => `/admin/customers/${encodeURIComponent(phone)}`,
  adminCoupons: "/admin/coupons",
  adminProducts: "/admin/products",
  adminProductNew: "/admin/products/new",
  adminProduct: (id: number) => `/admin/products/${id}`,
  adminProductPreview: (id: number) => `/admin/products/${id}/preview`,
  adminCategories: "/admin/categories",
  adminInventory: "/admin/inventory",
  adminContent: "/admin/content",
  adminSettings: "/admin/settings",
  adminSettingsDelivery: "/admin/settings/delivery",
  adminSettingsNotifications: "/admin/settings/notifications",
  adminStaff: "/admin/settings/staff",
  adminSettingsTaxes: "/admin/settings/taxes",
  adminLogin: "/admin/login",
  adminForgotPassword: "/admin/forgot-password",
  /** The address the API puts in the email for staff (AM-85). */
  adminSetPassword: "/admin/set-password",
  /** Home-page anchors: there is no separate categories / flash-sale page in the plan (§4.1). */
  categoriesSection: "/#categories",
  flashSale: "/#flash-sale",
} as const;

/** Pages under /account that guests can open. */
export const publicAccountPages: readonly string[] = [routes.login, routes.forgotPassword, routes.resetPassword];

/** Pages under /admin that work without a staff login. */
export const publicAdminPages: readonly string[] = [
  routes.adminLogin,
  routes.adminForgotPassword,
  routes.adminSetPassword,
];

/** Staff login page that returns to `path` afterwards. */
export const adminSignInPath = (path: string) => `${routes.adminLogin}?next=${encodeURIComponent(path)}`;

/** Login page that returns to `path` afterwards. */
export const signInPath = (path: string) => `${routes.login}?next=${encodeURIComponent(path)}`;

/** Fixed links at the start of the header nav, before the menu categories (PDF 29). */
export const headerNavLeading = [
  { label: en.shell.nav.home, href: routes.home },
  { label: en.shell.nav.offerZone, href: routes.offers },
] as const;

/** Payment chips in the footer's bottom row (PDF 30). Not part of /store-info. */
export const footerPayments = ["bKash", "Nagad", "Rocket", "VISA", "Mastercard", en.shell.footer.cod] as const;
