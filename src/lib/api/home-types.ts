import type { FlashSaleItem, ProductSummary } from "./product-types";

/**
 * GET /api/v1/home (Done comment on AM-28). `sections` holds only the enabled sections, in the
 * admin's order; render them in the order received. Every text comes in Bangla and English.
 */

export type HeroSlide = {
  id: number;
  headlineBn: string;
  headlineEn: string;
  subtitleBn: string | null;
  subtitleEn: string | null;
  ctaLabelBn: string | null;
  ctaLabelEn: string | null;
  linkUrl: string | null;
  /** 1600 × 640 */
  desktopImageUrl: string;
  /** 800 × 800 */
  mobileImageUrl: string;
};

export type PromoTile = { imageUrl: string; linkUrl: string; altBn: string; altEn: string };

export type TrustBadge = { icon: string; titleBn: string; titleEn: string; textBn: string; textEn: string };

export type HomeCategoryTile = {
  /** "link" tiles (e.g. Offer zone) are not categories and have no product count. */
  type: "category" | "link";
  slug: string | null;
  nameBn: string;
  nameEn: string;
  imageUrl: string | null;
  icon: string | null;
  productCount: number | null;
  linkUrl: string;
};

export type FlashSale = {
  id: number;
  titleBn: string | null;
  titleEn: string | null;
  /** ISO date in UTC. */
  endsAt: string;
  items: FlashSaleItem[];
};

export type BrandBannerContent = {
  headlineBn: string;
  headlineEn: string;
  textBn: string | null;
  textEn: string | null;
  ctaLabelBn: string;
  ctaLabelEn: string;
  linkUrl: string;
  imageUrls: string[];
};

export type Testimonial = {
  id: number;
  quoteBn: string;
  quoteEn: string | null;
  authorName: string;
  locationBn: string | null;
  locationEn: string | null;
  rating: number;
};

export type HomeSection =
  | { key: "HERO"; slides: HeroSlide[]; promoTiles: PromoTile[] }
  | { key: "TRUST_STRIP"; badges: TrustBadge[] }
  | { key: "CATEGORIES"; tiles: HomeCategoryTile[] }
  | { key: "FLASH_SALE"; flashSale: FlashSale }
  | { key: "BEST_SELLERS"; products: ProductSummary[] }
  | { key: "BRAND_BANNER"; banner: BrandBannerContent }
  | { key: "COMBO_OFFERS"; products: ProductSummary[] }
  | { key: "JUST_FOR_YOU"; products: ProductSummary[]; hasMore: boolean }
  | { key: "TESTIMONIALS"; testimonials: Testimonial[] };

export type Home = { serverTime: string; sections: HomeSection[] };
