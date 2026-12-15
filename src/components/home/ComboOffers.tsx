import Image from "next/image";
import { ButtonLink } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { ProductSummary } from "@/lib/api/product-types";
import { formatTaka } from "@/lib/format";
import { SectionHeader } from "./SectionHeader";

/** Combo offers: three wide cards with the photo on the left (PDF 01). */
export function ComboOffers({ products }: { products: ProductSummary[] }) {
  return (
    <>
      <SectionHeader title={en.home.comboOffers} href={routes.combos} linkLabel={en.home.allCombos} />
      <ul className="grid gap-grid-gap-mobile md:grid-cols-2 md:gap-grid-gap xl:grid-cols-3">
        {products.slice(0, 3).map((product) => (
          <li key={product.id}>
            <ComboCard product={product} />
          </li>
        ))}
      </ul>
    </>
  );
}

function ComboCard({ product }: { product: ProductSummary }) {
  const { price, compareAtPrice } = product.variant;
  return (
    <article className="flex h-full min-h-[176px] items-center gap-[18px] rounded-card border border-border bg-white p-[17px]">
      <div className="relative size-[110px] shrink-0 overflow-hidden rounded-lg bg-banner xl:size-[134px]">
        {product.imageUrl ? <Image src={product.imageUrl} alt="" fill sizes="134px" className="object-cover" /> : null}
      </div>
      <div className="flex min-w-0 flex-col items-start">
        <span className="inline-flex h-[22px] items-center rounded-badge bg-rust px-2 text-13 leading-none font-semibold whitespace-nowrap text-white">
          {en.home.comboBadge(product.discountPercent)}
        </span>
        <h3 className="mt-1.5 line-clamp-2 font-sans text-16 leading-[1.4] font-semibold text-ink">{product.nameEn}</h3>
        <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 font-display">
          <span className="sr-only">{en.product.price}</span>
          <span className="text-18 font-bold text-green-800">{formatTaka(price)}</span>
          {compareAtPrice !== null && compareAtPrice > price ? (
            <>
              <span className="sr-only">{en.product.oldPrice}</span>
              <del className="text-14 text-subtle">{formatTaka(compareAtPrice)}</del>
            </>
          ) : null}
        </p>
        <ButtonLink
          href={routes.product(product.slug)}
          size="sm"
          variant="outline"
          className="mt-1.5"
          aria-label={en.home.viewDetailsNamed(product.nameEn)}
        >
          {en.home.viewDetails}
        </ButtonLink>
      </div>
    </article>
  );
}
