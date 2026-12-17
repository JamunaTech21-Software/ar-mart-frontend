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
import { pageMetadata } from "@/lib/seo";

/** Prerenders every category. Next.js needs at least one entry, also when the API is down at build time. */
export async function generateStaticParams() {
  const slugs = (list: Category[]): string[] => list.flatMap((c) => [c.slug, ...slugs(c.children)]);
  const all = slugs((await getCategories()) ?? []);
  return (all.length > 0 ? all : ["spices"]).map((slug) => ({ slug }));
}

/**
 * Does not read `searchParams`: that would move the tags out of the prerendered <head> (AM-37), so filtered
 * lists and later pages all point to the plain category page.
 */
export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const result = await getCategory(slug);
  if (result.status === "not-found") return { title: en.notFound.title };
  if (result.status === "error") return {};
  const { nameEn, imageUrl } = result.category;
  return pageMetadata({
    title: nameEn,
    description: en.listing.meta.category(nameEn),
    path: routes.category(slug),
    image: imageUrl,
  });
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
