import { ProductCard } from "@/components/catalog/ProductCard";
import { productRow } from "@/components/catalog/product-grid";
import { SectionHeader } from "@/components/home/SectionHeader";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { ProductDetail, ProductReview } from "@/lib/api/product-types";
import type { StoreInfo } from "@/lib/api/shell-types";
import { ProductOverview } from "./ProductOverview";
import { ProductReviews } from "./ProductReviews";
import { ProductTabs } from "./ProductTabs";
import { RatingSummary } from "./RatingSummary";

type ProductViewProps = {
  product: ProductDetail;
  /** null when they could not be loaded. */
  reviews: { reviews: ProductReview[]; hasMore: boolean } | null;
  storeInfo: Pick<StoreInfo, "whatsappUrl" | "deliveryHighlights"> | null;
  /** In the admin (AM-103): looks the same, but nothing can be ordered or reviewed. */
  preview?: boolean;
};

/** Everything below the breadcrumb of the product page (PDF 03). */
export function ProductView({ product, reviews, storeInfo, preview = false }: ProductViewProps) {
  return (
    <>
      {/* The keys reset the chosen size, quantity, photo and tab when another product opens. */}
      <ProductOverview
        key={`overview-${product.id}`}
        product={product}
        whatsappUrl={storeInfo?.whatsappUrl ?? null}
        deliveryHighlights={storeInfo?.deliveryHighlights ?? []}
        preview={preview}
      />
      <ProductTabs
        key={`tabs-${product.id}`}
        tabs={[
          ...textTab("description", en.productPage.description, product.descriptionEn),
          ...textTab("usage", en.productPage.usage, product.usageEn),
          {
            id: "reviews",
            label: en.productPage.reviews(product.rating.count),
            content: <ProductReviews slug={product.slug} initial={reviews} />,
          },
        ]}
        aside={<RatingSummary slug={product.slug} rating={product.rating} preview={preview} />}
      />
      <RelatedProducts product={product} />
    </>
  );
}

/** The API sends these texts as sanitised HTML (AM-27). A product without the text has no such tab. */
function textTab(id: string, label: string, html: string | null) {
  if (!html) return [];
  return [{ id, label, content: <div className="rich-text" dangerouslySetInnerHTML={{ __html: html }} /> }];
}

function RelatedProducts({ product }: { product: ProductDetail }) {
  if (product.related.length === 0) return null;
  return (
    <section className="mt-[26px]">
      <SectionHeader
        title={en.productPage.related}
        href={product.category ? routes.category(product.category.slug) : undefined}
        linkLabel={en.home.viewAll}
      />
      <ul className={productRow}>
        {product.related.slice(0, 4).map((item) => (
          <li key={item.id}>
            <ProductCard product={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
