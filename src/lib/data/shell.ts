import { cacheLife, cacheTag } from "next/cache";
import { api } from "@/lib/api";
import type { Category, StoreInfo } from "@/lib/api/shell-types";

/*
 * Cached loaders for the store shell (header, nav, footer). They run on the server,
 * so the shell is in the prerendered HTML (SEO), and refresh in the background (ISR).
 *
 * If the API cannot be reached (e.g. during a build without a backend), they return
 * null and are cached for only a minute, so the site still renders and recovers soon.
 * Tags let the admin panel revalidate them on change (revalidateTag) in later phases.
 */

export const SHELL_TAGS = { categories: "categories", storeInfo: "store-info" } as const;

export async function getCategories(): Promise<Category[] | null> {
  "use cache";
  cacheTag(SHELL_TAGS.categories);
  try {
    const { data } = await api.get<Category[]>("/categories");
    cacheLife("hours");
    return data;
  } catch (err) {
    console.error(`[shell] GET /categories failed: ${err instanceof Error ? err.message : String(err)}`);
    cacheLife({ stale: 30, revalidate: 60, expire: 300 });
    return null;
  }
}

export async function getStoreInfo(): Promise<StoreInfo | null> {
  "use cache";
  cacheTag(SHELL_TAGS.storeInfo);
  try {
    const { data } = await api.get<StoreInfo>("/store-info");
    cacheLife("hours");
    return data;
  } catch (err) {
    console.error(`[shell] GET /store-info failed: ${err instanceof Error ? err.message : String(err)}`);
    cacheLife({ stale: 30, revalidate: 60, expire: 300 });
    return null;
  }
}

/** Top-level categories shown in the header nav, in API order. */
export function menuCategories(categories: Category[] | null): Category[] {
  return (categories ?? []).filter((c) => c.showInMenu);
}

/** "09600-000000" → "tel:09600000000" */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

