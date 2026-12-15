import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { en } from "@/i18n/en";
import { getHome } from "@/lib/data/home";
import { getCategories } from "@/lib/data/shell";
import { toCategoryTile } from "@/lib/category";
import { CategoryTile } from "@/components/catalog/CategoryTile";
import { ProductCard } from "@/components/catalog/ProductCard";
import { productGrid } from "@/components/catalog/product-grid";
import { UiKitPreview } from "./UiKitPreview";

/** Dev-only visual check of the UI kit against PDF 22–33. Not served in production. */
export const metadata: Metadata = { title: en.uiKit.title, robots: { index: false, follow: false } };

/** Product cards from GET /home. */
async function getPreviewProducts() {
  const sections = (await getHome())?.sections ?? [];
  const flash = sections.find((s) => s.key === "FLASH_SALE");
  const best = sections.find((s) => s.key === "BEST_SELLERS");
  const forYou = sections.find((s) => s.key === "JUST_FOR_YOU");
  return {
    flashSale: flash?.flashSale.items ?? [],
    bestSellers: best?.products.slice(0, 4) ?? [],
    justForYou: forYou?.products ?? [],
  };
}

export default async function UiKitPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const [categories, products] = await Promise.all([getCategories(), getPreviewProducts()]);
  const tiles = (categories ?? []).flatMap((c) => [c, ...c.children]).map(toCategoryTile);

  return (
    <>
      <UiKitPreview />
      <section className="page-container pb-10">
        <h2 className="mb-5 text-18 font-semibold text-ink">27 · Product card (live data)</h2>
        <ul className={productGrid} data-preview="just-for-you">
          {products.justForYou.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
        <h2 className="mt-8 mb-5 text-18 font-semibold text-ink">27 · With “Buy now” (best sellers, PDF 01)</h2>
        <ul className={productGrid} data-preview="best-sellers">
          {products.bestSellers.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} showBuyNow />
            </li>
          ))}
        </ul>
        <h2 className="mt-8 mb-5 text-18 font-semibold text-ink">27 · Flash sale (PDF 01)</h2>
        <ul className={productGrid} data-preview="flash-sale">
          {products.flashSale.map(({ product, ...sale }) => (
            <li key={product.id}>
              <ProductCard product={product} flashSale={sale} />
            </li>
          ))}
        </ul>
      </section>
      <section className="page-container pb-10">
        <div className="rounded-card bg-white p-5 shadow-card md:p-8">
          <h2 className="mb-5 text-18 font-semibold text-ink">28 · Category tile (live data)</h2>
          <ul className="grid grid-cols-2 gap-tile-gap sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {tiles.map((t) => (
              <li key={t.href}>
                <CategoryTile {...t} />
              </li>
            ))}
          </ul>
          <ul className="mt-8 flex gap-3 overflow-x-auto pb-2">
            {tiles.map((t) => (
              <li key={t.href}>
                <CategoryTile {...t} variant="round" />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
