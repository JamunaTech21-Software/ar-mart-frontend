import type { Metadata } from "next";
import { ListingPage } from "@/components/listing/ListingPage";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { parseFilters } from "@/lib/listing";

const t = en.listing;

export async function generateMetadata({ searchParams }: PageProps<"/search">): Promise<Metadata> {
  const { q } = parseFilters(await searchParams);
  return {
    title: q ? t.searchTitle(q) : t.allProducts,
    // Search results are endless combinations; search engines index the category pages instead.
    robots: { index: false, follow: true },
  };
}

/** Search results for ?q=, optionally within ?category=; without words it lists every product. */
export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <ListingPage
      title={t.allProducts}
      crumbs={[{ label: t.searchCrumb }]}
      basePath={routes.search}
      searchParams={searchParams}
    />
  );
}
