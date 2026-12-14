/**
 * Response shapes for the site-shell endpoints (Swagger tags Catalog and Content;
 * Done comments on AM-24 and AM-29). Every text comes in Bangla and English; the UI
 * shows English for now.
 */

/** GET /api/v1/categories — one node of the category tree, in menu order. */
export type Category = {
  id: number;
  slug: string;
  nameBn: string;
  nameEn: string;
  /** Full URL under {API}/uploads, or null → show `icon` instead. */
  imageUrl: string | null;
  /** wheat, droplet, honey-jar, date, seed, pickle-jar, tea-cup, gift, badge-check, tag, pepper */
  icon: string | null;
  /** Top-level categories with true appear in the header nav. */
  showInMenu: boolean;
  /** Published products in this category and all its sub-categories. */
  productCount: number;
  children: Category[];
};

export type SocialPlatform = "facebook" | "instagram" | "youtube" | "linkedin" | "tiktok" | "whatsapp";

export type FooterLink = { labelBn: string; labelEn: string; href: string };
export type FooterColumn = { titleBn: string; titleEn: string; links: FooterLink[] };

export type DeliveryHighlight = {
  icon: string;
  titleBn?: string;
  titleEn: string;
  textBn?: string;
  textEn: string;
};

/** GET /api/v1/store-info — everything the header, footer and delivery box need. */
export type StoreInfo = {
  taglineBn: string;
  taglineEn: string;
  hotline: string;
  whatsapp: string;
  whatsappUrl: string;
  email: string;
  addressBn: string;
  addressEn: string;
  socialLinks: { platform: SocialPlatform | string; url: string }[];
  footerColumns: FooterColumn[];
  deliveryHighlights: DeliveryHighlight[];
  /** null when the admin switched the announcement bar off. */
  announcement: { textBn: string; textEn: string } | null;
};
