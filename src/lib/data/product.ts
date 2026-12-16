import { cacheLife, cacheTag } from "next/cache";
import { api, isApiError } from "@/lib/api";
import type { ProductDetail, ProductReview } from "@/lib/api/product-types";
import { REVIEWS_PER_PAGE } from "@/lib/product";

export const PRODUCTS_TAG = "products";

/** Failures are kept only briefly, so the page recovers soon. */
const SHORT = { stale: 30, revalidate: 60, expire: 300 };

function logFailure(path: string, err: unknown) {
  console.error(`[product] GET ${path} failed: ${err instanceof Error ? err.message : String(err)}`);
}

/** One product. Refreshes about once a minute, so price and stock stay current. */
export async function getProduct(
  slug: string,
): Promise<{ status: "ok"; product: ProductDetail } | { status: "not-found" } | { status: "error" }> {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  const path = `/products/${encodeURIComponent(slug)}`;
  try {
    const { data } = await api.get<ProductDetail>(path);
    cacheLife("minutes");
    return { status: "ok", product: data };
  } catch (err) {
    cacheLife(SHORT);
    if (isApiError(err) && err.isNotFound) return { status: "not-found" };
    logFailure(path, err);
    return { status: "error" };
  }
}

/** First page of the approved reviews, newest first; null when they cannot be loaded. */
export async function getFirstReviews(slug: string): Promise<{ reviews: ProductReview[]; hasMore: boolean } | null> {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  const path = `/products/${encodeURIComponent(slug)}/reviews`;
  try {
    const { data, meta } = await api.get<ProductReview[]>(path, { query: { page: 1, limit: REVIEWS_PER_PAGE } });
    cacheLife("minutes");
    return { reviews: data, hasMore: (meta?.totalPages ?? 1) > 1 };
  } catch (err) {
    cacheLife(SHORT);
    // An unknown product is already handled by getProduct.
    if (!(isApiError(err) && err.isNotFound)) logFailure(path, err);
    return null;
  }
}

/** Slugs of all published products, to prerender their pages; empty when the API is down. */
export async function getProductSlugs(): Promise<string[]> {
  const path = "/seo/sitemap";
  try {
    const { data } = await api.get<{ products: { slug: string }[] }>(path);
    return data.products.map((p) => p.slug);
  } catch (err) {
    logFailure(path, err);
    return [];
  }
}
