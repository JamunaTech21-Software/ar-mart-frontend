import { cacheLife, cacheTag } from "next/cache";
import { api } from "@/lib/api";
import type { CheckoutOptions } from "@/lib/api/checkout-types";

/** Delivery zones and payment methods, the same for everyone; null when they cannot be loaded. */
export async function getCheckoutOptions(): Promise<CheckoutOptions | null> {
  "use cache";
  cacheTag("checkout-options");
  try {
    const { data } = await api.get<CheckoutOptions>("/checkout/options");
    cacheLife("minutes");
    return data;
  } catch (err) {
    console.error(`[checkout] GET /checkout/options failed: ${err instanceof Error ? err.message : String(err)}`);
    cacheLife({ stale: 30, revalidate: 60, expire: 300 });
    return null;
  }
}
