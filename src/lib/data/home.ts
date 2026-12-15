import { cacheLife, cacheTag } from "next/cache";
import { api } from "@/lib/api";
import type { Home } from "@/lib/api/home-types";

export const HOME_TAG = "home";

/**
 * Cached loader for the home page. Refreshes about once a minute, so prices, stock labels and the
 * flash sale stay current. Returns null (cached briefly) when the API cannot be reached.
 */
export async function getHome(): Promise<Home | null> {
  "use cache";
  cacheTag(HOME_TAG);
  try {
    const { data } = await api.get<Home>("/home");
    cacheLife("minutes");
    return data;
  } catch (err) {
    console.error(`[home] GET /home failed: ${err instanceof Error ? err.message : String(err)}`);
    cacheLife({ stale: 30, revalidate: 60, expire: 300 });
    return null;
  }
}
