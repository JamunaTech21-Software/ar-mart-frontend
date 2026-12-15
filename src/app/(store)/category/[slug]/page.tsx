import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ListingPage, ListingPageSkeleton } from "@/components/listing/ListingPage";
import { Alert } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { Category } from "@/lib/api/shell-types";
import { getCategory } from "@/lib/data/listing";
import { getCategories } from "@/lib/data/shell";
import { listingHref, NO_FILTERS, parseFilters } from "@/lib/listing";

/** Prerenders every category. Next.js needs at least one entry, also when the API is down at build time. */
export async function generateStaticParams() {
  const slugs = (list: Category[]): string[] => list.flatMap((c) => [c.slug, ...slugs(c.children)]);
  const all = slugs((await getCategories()) ?? []);
  return (all.length > 0 ? all : ["spices"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params, searchParams }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const result = await getCategory(slug);
  if (result.status !== "ok") return {};
  const { nameEn, imageUrl } = result.category;
  const { page } = parseFilters(await searchParams);
  const title = en.listing.meta.page(nameEn, page);
  const description = en.listing.meta.category(nameEn);
  // Filtered and sorted versions all point to the plain category page.
  const url = listingHref(routes.category(slug), { ...NO_FILTERS, page });
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: en.site.name, images: imageUrl ? [imageUrl] : undefined },
  };
}

/** The placeholder shows at once when a category link is clicked; direct visits get the prerendered page. */
export default function CategoryPage(props: PageProps<"/category/[slug]">) {
  return (
    <Suspense fallback={<ListingPageSkeleton />}>
      <CategoryListing {...props} />
    </Suspense>
  );
}

async function CategoryListing({ params, searchParams }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const result = await getCategory(slug);
  if (result.status === "not-found") notFound();
  if (result.status === "error") {
    return (
      <div className="page-container py-10">
        <Alert tone="error">{en.errors.network}</Alert>
      </div>
    );
  }

  const { category } = result;
  return (
    <ListingPage
      title={category.nameEn}
      crumbs={category.breadcrumb.map((c, i, all) => ({
        label: c.nameEn,
        href: i < all.length - 1 ? routes.category(c.slug) : undefined,
      }))}
      basePath={routes.category(slug)}
      scope={{ category: slug }}
      searchParams={searchParams}
    />
  );
}
