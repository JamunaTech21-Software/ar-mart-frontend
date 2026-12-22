import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ActiveCategory } from "@/components/layout/ActiveCategory";
import { PageFrame } from "@/components/layout/PageFrame";
import { ProductView } from "@/components/product/ProductView";
import { JsonLd } from "@/components/seo/JsonLd";
import { Alert } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { getFirstReviews, getProduct } from "@/lib/data/product";
import { getSitemapEntries } from "@/lib/data/seo";
import { getStoreInfo } from "@/lib/data/shell";
import { productJsonLd } from "@/lib/product";
import { pageMetadata } from "@/lib/seo";

type Props = PageProps<"/product/[slug]">;

/** Prerenders every product. Next.js needs at least one entry, also when the API is down at build time. */
export async function generateStaticParams() {
  const { products } = await getSitemapEntries();
  return products.length > 0 ? products.map(({ slug }) => ({ slug })) : [{ slug: "chili-powder" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const result = await getProduct(slug);
  if (result.status === "not-found") return { title: en.notFound.title };
  if (result.status === "error") return {};
  const { nameEn, shortDescriptionEn, images, seo } = result.product;
  return pageMetadata({
    title: seo.metaTitle ?? nameEn,
    description: seo.metaDescription ?? shortDescriptionEn ?? en.listing.meta.category(nameEn),
    path: routes.product(slug),
    image: images[0],
    // The admin's own title already has the shop name in it.
    absoluteTitle: seo.metaTitle !== null,
  });
}

/** Product page (PDF 03). The placeholder shows at once when a product link is clicked. */
export default function ProductPage({ params }: Props) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <Product params={params} />
    </Suspense>
  );
}

async function Product({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const [result, reviews, storeInfo] = await Promise.all([getProduct(slug), getFirstReviews(slug), getStoreInfo()]);
  if (result.status === "not-found") notFound();
  if (result.status === "error") {
    return (
      <div className="page-container py-10">
        <Alert tone="error">{en.errors.network}</Alert>
      </div>
    );
  }

  const { product } = result;
  const crumbs = product.breadcrumb.map((c) => ({ label: c.nameEn, href: routes.category(c.slug) }));
  const topCategory = product.breadcrumb[0];

  return (
    <PageFrame crumbs={[...crumbs, { label: product.nameEn }]} path={routes.product(slug)}>
      <JsonLd data={productJsonLd(product)} />
      {topCategory ? <ActiveCategory slug={topCategory.slug} /> : null}
      <ProductView product={product} reviews={reviews} storeInfo={storeInfo} />
    </PageFrame>
  );
}

function ProductSkeleton() {
  const block = "rounded-card border border-border bg-white";
  return (
    <PageFrame crumbs={[{ label: "…" }]}>
      <div className="grid gap-5 md:grid-cols-2 md:gap-6 xl:gap-10" aria-busy="true">
        <div className="aspect-square rounded-card border border-border bg-sand" />
        <div>
          <p className="font-display text-22 font-bold text-ink md:text-28">{en.home.loading}</p>
          <div className={`mt-5 h-[300px] ${block}`} />
        </div>
      </div>
      <div className={`mt-8 h-[380px] ${block}`} />
    </PageFrame>
  );
}
