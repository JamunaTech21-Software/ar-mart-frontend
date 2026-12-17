import type { Metadata } from "next";
import { ListingPage } from "@/components/listing/ListingPage";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { pageMetadata } from "@/lib/seo";

const t = en.listing;

/** The same for every filter and page number, so that the tags are in the prerendered <head> (AM-37). */
export const metadata: Metadata = pageMetadata({
  title: t.offersTitle,
  description: t.meta.offers,
  path: routes.offers,
});

/** Offer zone: the product list limited to products with a reduced price (plan.md §4.1). */
export default function OffersPage({ searchParams }: PageProps<"/offers">) {
  return (
    <ListingPage
      title={t.offersTitle}
      crumbs={[{ label: t.offersTitle }]}
      basePath={routes.offers}
      scope={{ onOffer: true }}
      searchParams={searchParams}
    />
  );
}
