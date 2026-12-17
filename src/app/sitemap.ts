import type { MetadataRoute } from "next";
import { routes } from "@/config/store";
import { getSitemapEntries } from "@/lib/data/seo";
import { env } from "@/lib/env";

/** Every page that search engines should index. Refreshes hourly, so new products appear by themselves. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, categories } = await getSitemapEntries();
  return [
    { url: `${env.siteUrl}${routes.home}` },
    { url: `${env.siteUrl}${routes.offers}` },
    { url: `${env.siteUrl}${routes.trackOrder}` },
    ...categories.map((c) => ({ url: `${env.siteUrl}${routes.category(c.slug)}`, lastModified: c.updatedAt })),
    ...products.map((p) => ({ url: `${env.siteUrl}${routes.product(p.slug)}`, lastModified: p.updatedAt })),
  ];
}
