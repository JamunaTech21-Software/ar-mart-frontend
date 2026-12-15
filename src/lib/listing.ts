import type { Query } from "@/lib/api";
import { PRODUCT_SORTS, type ProductSort } from "@/lib/api/listing-types";

/** The design's grid is 3 × 3 (PDF 02). */
export const LISTING_PAGE_SIZE = 9;

/**
 * The filters of the category, offers and search pages. They live in the page URL under the same names
 * as the API's query params, so every filtered list can be shared.
 */
export type ListingFilters = {
  q: string;
  /** Only on the search page (header category dropdown); category pages have it in the path. */
  category: string;
  subcategory: string[];
  minPrice: number | null;
  maxPrice: number | null;
  /** Grams. */
  weight: number[];
  inStock: boolean;
  onOffer: boolean;
  minRating: number | null;
  /** null = the default: relevance for a search, otherwise popularity. */
  sort: ProductSort | null;
  page: number;
};

/** What the route itself fixes: the category in the path, or "on offer" for /offers. */
export type ListingScope = { category?: string; onOffer?: true };

export const NO_FILTERS: ListingFilters = {
  q: "",
  category: "",
  subcategory: [],
  minPrice: null,
  maxPrice: null,
  weight: [],
  inStock: false,
  onOffer: false,
  minRating: null,
  sort: null,
  page: 1,
};

export type SearchParams = Record<string, string | string[] | undefined>;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_LIST = 20;
const MAX_PRICE = 10_000_000;

/** Reads the filters from the URL. Anything invalid is dropped, so a mistyped URL never fails. */
export function parseFilters(params: SearchParams): ListingFilters {
  const one = (key: string) => [params[key]].flat()[0]?.trim() ?? "";
  // Lists may be comma-separated or repeated.
  const list = (key: string) => [...new Set([params[key]].flat().flatMap((v) => v?.split(",") ?? []))];
  const int = (text: string, min: number, max: number) => {
    const n = /^\d+$/.test(text) ? Number(text) : NaN;
    return n >= min && n <= max ? n : null;
  };

  const category = one("category");
  const sort = one("sort");
  let minPrice = int(one("minPrice"), 0, MAX_PRICE);
  let maxPrice = int(one("maxPrice"), 0, MAX_PRICE);
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];

  return {
    q: one("q").slice(0, 100),
    category: SLUG.test(category) ? category : "",
    subcategory: list("subcategory")
      .filter((slug) => SLUG.test(slug))
      .slice(0, MAX_LIST),
    minPrice,
    maxPrice,
    weight: list("weight")
      .flatMap((w) => int(w, 1, 1_000_000) ?? [])
      .slice(0, MAX_LIST),
    inStock: one("inStock") === "true",
    onOffer: one("onOffer") === "true",
    minRating: int(one("minRating"), 1, 5),
    sort: PRODUCT_SORTS.find((s) => s === sort) ?? null,
    page: int(one("page"), 1, 1000) ?? 1,
  };
}

/** The filters as query params; empty ones are left out. */
function toParams(f: ListingFilters): Record<string, string> {
  const all: Record<string, string | number | boolean | null> = {
    q: f.q,
    category: f.category,
    subcategory: f.subcategory.join(","),
    minPrice: f.minPrice,
    maxPrice: f.maxPrice,
    weight: f.weight.join(","),
    inStock: f.inStock,
    onOffer: f.onOffer,
    minRating: f.minRating,
    sort: f.sort,
    page: f.page > 1 ? f.page : null,
  };
  return Object.fromEntries(
    Object.entries(all).flatMap(([key, v]) => (v === null || v === false || v === "" ? [] : [[key, String(v)]])),
  );
}

/** The page URL for a set of filters, e.g. /category/spices?subcategory=ground-spices&weight=250 */
export function listingHref(basePath: string, filters: ListingFilters): string {
  const query = new URLSearchParams(toParams(filters)).toString().replaceAll("%2C", ",");
  return query ? `${basePath}?${query}` : basePath;
}

export function toApiQuery(filters: ListingFilters, scope: ListingScope): Query {
  return { ...toParams(filters), ...scope, limit: LISTING_PAGE_SIZE };
}
