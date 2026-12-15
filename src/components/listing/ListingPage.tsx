import { Suspense } from "react";
import { PageFrame } from "@/components/layout/PageFrame";
import type { Crumb } from "@/components/ui";
import { en } from "@/i18n/en";
import type { ListingScope, SearchParams } from "@/lib/listing";
import { ProductListing, ProductListingSkeleton } from "./ProductListing";

/**
 * Category / search results page (PDF 02), shared by /category/[slug], /offers and /search.
 * The breadcrumb is prerendered; the list depends on the URL's filters and is rendered per request.
 */
export function ListingPage({
  title,
  crumbs,
  basePath,
  scope,
  searchParams,
}: {
  title: string;
  /** Trail after "Home"; the last one is this page. */
  crumbs: Crumb[];
  basePath: string;
  scope?: ListingScope;
  searchParams: Promise<SearchParams>;
}) {
  return (
    <PageFrame crumbs={crumbs} path={basePath}>
      <Suspense fallback={<ProductListingSkeleton title={title} />}>
        <ProductListing title={title} basePath={basePath} scope={scope} searchParams={searchParams} />
      </Suspense>
    </PageFrame>
  );
}

/** The whole page as a placeholder, while the category itself is still loading. */
export function ListingPageSkeleton() {
  return (
    <PageFrame crumbs={[{ label: "…" }]}>
      <ProductListingSkeleton title={en.home.loading} />
    </PageFrame>
  );
}
