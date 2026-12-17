import type { MetadataRoute } from "next";
import { routes } from "@/config/store";
import { env } from "@/lib/env";

/**
 * Keeps crawlers out of personal and admin pages (routes in plan.md §4.1).
 * /search is not listed: it is "noindex", and crawlers must be able to open it to see that.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", routes.account, routes.cart, routes.checkout, "/order/"] },
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
