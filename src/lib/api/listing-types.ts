import type { PageMeta } from "./types";

/** GET /api/v1/products (Done comments on AM-25 and AM-26). */

export const PRODUCT_SORTS = ["relevance", "popular", "newest", "price_asc", "price_desc"] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

/** Each count is the number of products there would be with that option ticked. */
export type ProductFacets = {
  /** Sub-categories of the current category; top-level categories on a search without one. */
  categories: { slug: string; nameBn: string; nameEn: string; count: number }[];
  /** Slider limits in Taka, ignoring the price filter itself; null when nothing matches. */
  price: { min: number; max: number } | null;
  weights: { grams: number; labelBn: string; labelEn: string; count: number }[];
  inStock: number;
  onOffer: number;
  rating4Plus: number;
};

export type ProductListMeta = PageMeta & { sort: ProductSort; facets: ProductFacets };

/** GET /api/v1/categories/:slug (AM-24). */
export type CategoryDetail = {
  id: number;
  slug: string;
  nameBn: string;
  nameEn: string;
  imageUrl: string | null;
  productCount: number;
  /** From the top-level category down to this one. */
  breadcrumb: { slug: string; nameBn: string; nameEn: string }[];
};
