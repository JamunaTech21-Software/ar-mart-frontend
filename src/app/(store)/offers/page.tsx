import type { Metadata } from "next";
import { ListingPage } from "@/components/listing/ListingPage";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { listingHref, NO_FILTERS, parseFilters } from "@/lib/listing";

const t = en.listing;

export async function generateMetadata({ searchParams }: PageProps<"/offers">): Promise<Metadata> {
  const { page } = parseFilters(await searchParams);
  const title = t.meta.page(t.offersTitle, page);
  const description = t.meta.offers;
  const url = listingHref(routes.offers, { ...NO_FILTERS, page });
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: en.site.name },
  };
}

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
