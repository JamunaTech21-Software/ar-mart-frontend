import { en } from "@/i18n/en";

/**
 * Static store data for the layout shell (P0-FE-05, "static data for now").
 * Replaced by GET /store-info and the category API in Phase 1 (P1-BE-09, P1-FE-03).
 * Values are the placeholders shown in PDF 29 and 30.
 */
export const storeInfo = {
  hotline: "096XX-XXXXXX",
  /** tel: link target for the hotline (placeholder until /store-info). */
  hotlineHref: "tel:096XXXXXXXX",
  whatsappHref: "https://wa.me/",
  email: "support@armart.example",
  social: {
    facebook: "https://facebook.com/",
    linkedin: "https://linkedin.com/",
    youtube: "https://youtube.com/",
    whatsapp: "https://wa.me/",
  },
} as const;

export const routes = {
  home: "/",
  search: "/search",
  cart: "/cart",
  trackOrder: "/track-order",
  account: "/account",
  login: "/account/login",
  wishlist: "/account/wishlist",
  category: (slug: string) => `/category/${slug}`,
  /** Home-page anchors: there is no separate categories / flash-sale page in the plan (§4.1). */
  categoriesSection: "/#categories",
  flashSale: "/#flash-sale",
} as const;

/** Category nav under the header (PDF 29), in design order. */
export const headerNav = [
  { label: en.shell.nav.home, href: routes.home },
  { label: en.shell.nav.offerZone, href: routes.category("offer-zone") },
  { label: en.shell.nav.spices, href: routes.category("spices") },
  { label: en.shell.nav.riceLentils, href: routes.category("rice-lentils") },
  { label: en.shell.nav.oilGhee, href: routes.category("oil-ghee") },
  { label: en.shell.nav.honey, href: routes.category("honey") },
  { label: en.shell.nav.dates, href: routes.category("dates") },
  { label: en.shell.nav.combo, href: routes.category("combo-offers") },
] as const;

/** Options of the search bar's category dropdown (slug "" = all). */
export const searchCategories = [
  { label: en.shell.allCategories, value: "" },
  ...headerNav.slice(1).map((n) => ({ label: n.label, value: n.href.replace("/category/", "") })),
];

const f = en.shell.footer;

/** Footer link columns (PDF 30). Content pages are not designed yet (plan.md decision log). */
export const footerColumns = [
  {
    title: f.info.title,
    links: [
      { label: f.info.about, href: "/about" },
      { label: f.info.contact, href: "/contact" },
      { label: f.info.blog, href: "/blog" },
      { label: f.info.careers, href: "/careers" },
    ],
  },
  {
    title: f.shop.title,
    links: [
      { label: f.shop.spices, href: routes.category("spices") },
      { label: f.shop.riceLentils, href: routes.category("rice-lentils") },
      { label: f.shop.oilGhee, href: routes.category("oil-ghee") },
      { label: f.shop.comboOffers, href: routes.category("combo-offers") },
    ],
  },
  {
    title: f.help.title,
    links: [
      { label: f.help.trackOrder, href: routes.trackOrder },
      { label: f.help.returns, href: "/returns" },
      { label: f.help.delivery, href: "/delivery-policy" },
      { label: f.help.privacy, href: "/privacy-policy" },
    ],
  },
] as const;

/** Payment chips in the footer's bottom row (PDF 30). */
export const footerPayments = ["bKash", "Nagad", "Rocket", "VISA", "Mastercard", f.cod] as const;
