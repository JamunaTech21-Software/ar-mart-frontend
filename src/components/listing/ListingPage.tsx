import { Suspense, type ReactNode } from "react";
import { Breadcrumb, type Crumb } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { env } from "@/lib/env";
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
  const trail: Crumb[] = [{ label: en.shell.nav.home, href: routes.home }, ...crumbs];
  return (
    <Frame trail={trail}>
      <BreadcrumbJsonLd trail={trail} path={basePath} />
      <Suspense fallback={<ProductListingSkeleton title={title} />}>
        <ProductListing title={title} basePath={basePath} scope={scope} searchParams={searchParams} />
      </Suspense>
    </Frame>
  );
}

/** The whole page as a placeholder, while the category itself is still loading. */
export function ListingPageSkeleton() {
  return (
    <Frame trail={[{ label: en.shell.nav.home, href: routes.home }, { label: "…" }]}>
      <ProductListingSkeleton title={en.home.loading} />
    </Frame>
  );
}

function Frame({ trail, children }: { trail: Crumb[]; children: ReactNode }) {
  return (
    // PDF 02 has a white page; phones keep the cream background of PDF 10.
    <div className="md:bg-white">
      <div className="page-container pt-3.5 pb-10 md:pt-5 md:pb-14">
        <Breadcrumb items={trail} />
        <div className="mt-3.5 md:mt-[19px]">{children}</div>
      </div>
    </div>
  );
}

/** BreadcrumbList structured data for search engines. */
function BreadcrumbJsonLd({ trail, path }: { trail: Crumb[]; path: string }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      item: new URL(c.href ?? path, env.siteUrl).toString(),
    })),
  };
  return (
    <script
      type="application/ld+json"
      // "<" is escaped so a category name can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
