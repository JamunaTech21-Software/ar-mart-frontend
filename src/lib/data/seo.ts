import { cacheLife, cacheTag } from "next/cache";
import { api } from "@/lib/api";
import { PRODUCTS_TAG } from "./product";
import { SHELL_TAGS } from "./shell";

type Entry = { slug: string; updatedAt: string };

/** GET /api/v1/seo/sitemap (AM-30): all categories and published products; empty when the API is down. */
export async function getSitemapEntries(): Promise<{ products: Entry[]; categories: Entry[] }> {
  "use cache";
  cacheTag(PRODUCTS_TAG, SHELL_TAGS.categories);
  try {
    const { data } = await api.get<{ products: Entry[]; categories: Entry[] }>("/seo/sitemap");
    cacheLife("hours");
    return data;
  } catch (err) {
    console.error(`[seo] GET /seo/sitemap failed: ${err instanceof Error ? err.message : String(err)}`);
    cacheLife({ stale: 30, revalidate: 60, expire: 300 });
    return { products: [], categories: [] };
  }
}
