import { ProductCard } from "@/components/catalog/ProductCard";
import { productRow } from "@/components/catalog/product-grid";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { ProductSummary } from "@/lib/api/product-types";
import { SectionHeader } from "./SectionHeader";

/** One row of best sellers with "Buy now" (PDF 01). */
export function BestSellers({ products }: { products: ProductSummary[] }) {
  return (
    <>
      <SectionHeader title={en.home.bestSellers} href={routes.popular} linkLabel={en.home.viewAll} />
      <ul className={productRow}>
        {products.slice(0, 4).map((product) => (
          <li key={product.id}>
            <ProductCard product={product} showBuyNow />
          </li>
        ))}
      </ul>
    </>
  );
}
