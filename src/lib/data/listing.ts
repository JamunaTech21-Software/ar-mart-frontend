import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { api, isApiError } from "@/lib/api";
import type { CategoryDetail, ProductListMeta } from "@/lib/api/listing-types";
import type { ProductSummary } from "@/lib/api/product-types";
import { toApiQuery, type ListingFilters, type ListingScope } from "@/lib/listing";
import { SHELL_TAGS } from "./shell";

type Failure = { status: "not-found" } | { status: "error" };

function failure(label: string, err: unknown): Failure {
  if (isApiError(err) && err.isNotFound) return { status: "not-found" };
  console.error(`[listing] ${label} failed: ${err instanceof Error ? err.message : String(err)}`);
  return { status: "error" };
}

/** One category for its page title, breadcrumb and meta tags (cached like the header's categories). */
export async function getCategory(slug: string): Promise<{ status: "ok"; category: CategoryDetail } | Failure> {
  "use cache";
  cacheTag(SHELL_TAGS.categories);
  try {
    const { data } = await api.get<CategoryDetail>(`/categories/${encodeURIComponent(slug)}`);
    cacheLife("hours");
    return { status: "ok", category: data };
  } catch (err) {
    cacheLife({ stale: 30, revalidate: 60, expire: 300 });
    return failure(`GET /categories/${slug}`, err);
  }
}

/** Products and filter options for a list page. Not cached: prices, stock and counts are always current. */
export async function getProducts(
  filters: ListingFilters,
  scope: ListingScope,
): Promise<{ status: "ok"; products: ProductSummary[]; meta: ProductListMeta } | Failure> {
  // Only for real visits: a prefetch would start this request and then cancel it.
  await connection();
  try {
    const { data, meta } = await api.get<ProductSummary[], ProductListMeta>("/products", {
      query: toApiQuery(filters, scope),
    });
    if (!meta) throw new Error("response has no meta");
    return { status: "ok", products: data, meta };
  } catch (err) {
    return failure("GET /products", err);
  }
}
