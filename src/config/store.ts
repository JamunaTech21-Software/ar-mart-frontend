import { en } from "@/i18n/en";

/*
 * Site routes and the few shell items the API does not provide.
 * Categories and contact details come from the API (src/lib/data/shell.ts).
 */

export const routes = {
  home: "/",
  search: "/search",
  cart: "/cart",
  trackOrder: "/track-order",
  account: "/account",
  login: "/account/login",
  wishlist: "/account/wishlist",
  /** "Offer zone" is a link, not a category (AM-23 note). */
  offers: "/offers",
  /** "View all" of the best sellers: every product, most popular first. */
  popular: "/search?sort=popular",
  combos: "/category/combo-offers",
  category: (slug: string) => `/category/${slug}`,
  product: (slug: string) => `/product/${slug}`,
  /** Home-page anchors: there is no separate categories / flash-sale page in the plan (§4.1). */
  categoriesSection: "/#categories",
  flashSale: "/#flash-sale",
} as const;

/** Fixed links at the start of the header nav, before the menu categories (PDF 29). */
export const headerNavLeading = [
  { label: en.shell.nav.home, href: routes.home },
  { label: en.shell.nav.offerZone, href: routes.offers },
] as const;

/** Payment chips in the footer's bottom row (PDF 30). Not part of /store-info. */
export const footerPayments = ["bKash", "Nagad", "Rocket", "VISA", "Mastercard", en.shell.footer.cod] as const;
