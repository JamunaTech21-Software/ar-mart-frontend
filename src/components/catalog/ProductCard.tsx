import Image from "next/image";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { Button, ProductBadge, RatingStars } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { FlashSaleItem, ProductSummary } from "@/lib/api/product-types";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/format";
import { photoBadges } from "./product-badges";
import { WishlistButton } from "./WishlistButton";

/**
 * ProductCard — PDF 27; the one product tile for every grid (PDF 01, 02, 03, 10).
 *
 * Desktop: 14px side padding, rating, 15px name, 40px buttons.
 * Phone (PDF 10): 10px padding, no rating, 13px name, 36px button, no "Buy now".
 *
 * The whole card links to the product through the name's stretched link; the buttons sit above it.
 */
type ProductCardProps = {
  product: ProductSummary;
  /** Sale price and "sold" bar, for cards inside the flash-sale panel (PDF 01). */
  flashSale?: Omit<FlashSaleItem, "product">;
  /** Adds the orange "Buy now" button (PDF 01 best sellers). Left out where the card is too narrow. */
  showBuyNow?: boolean;
  /** `sizes` for the photo; the default fits the 2 / 3 / 4-column product grid. */
  imageSizes?: string;
  /** Pass true for cards above the fold. */
  preload?: boolean;
  className?: string;
};

const GRID_IMAGE_SIZES = "(min-width: 1280px) 283px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

export function ProductCard({
  product,
  flashSale,
  showBuyNow = false,
  imageSizes = GRID_IMAGE_SIZES,
  preload = false,
  className,
}: ProductCardProps) {
  const name = en.product.cardTitle(product.nameEn, product.variant.labelEn);
  const price = flashSale?.salePrice ?? product.variant.price;
  const oldPrice = flashSale?.regularPrice ?? product.variant.compareAtPrice;
  const discountPercent = flashSale ? flashSale.discountPercent : product.discountPercent;
  // A pre-order product can still be ordered when its stock is zero.
  const soldOut = product.stockStatus === "OUT_OF_STOCK" && !product.allowPreorder;

  return (
    <article
      className={cn(
        "@container group relative flex h-full flex-col overflow-hidden rounded-card border border-border bg-white shadow-card",
        className,
      )}
    >
      <div className="relative aspect-square shrink-0 overflow-hidden bg-sand">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt=""
            fill
            sizes={imageSizes}
            preload={preload}
            className={cn("object-cover", soldOut && "opacity-65 grayscale-75")}
          />
        ) : null}
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5">
          {photoBadges(product, discountPercent).map((kind) => (
            <ProductBadge key={kind} kind={kind} percent={discountPercent ?? undefined} />
          ))}
        </div>
      </div>

      <WishlistButton
        productId={product.id}
        name={name}
        iconSize={14}
        idleClass="text-muted hover:text-primary"
        className={cn(
          "absolute top-2.5 right-2.5 z-10 inline-flex size-8 items-center justify-center rounded-pill bg-white shadow-subtle",
          // 44px touch target around the 32px circle.
          "before:absolute before:-inset-1.5",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        )}
      />

      <div className="flex flex-1 flex-col p-2.5 md:px-3.5 md:py-4">
        <RatingStars average={product.rating.average} count={product.rating.count} className="mb-2 max-md:hidden" />

        {/* Always two lines tall, so prices and buttons line up across a row. */}
        <h3 className="line-clamp-2 min-h-[2lh] font-sans text-13 leading-[1.45] font-semibold text-ink md:text-15 md:leading-[1.45]">
          <Link
            href={routes.product(product.slug)}
            className={cn(
              "group-hover:text-primary after:absolute after:inset-0 after:rounded-card",
              "focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary",
            )}
          >
            {name}
          </Link>
        </h3>

        <p className="mt-1 flex flex-wrap items-baseline gap-x-2 font-display md:mt-1.5">
          <span className="sr-only">{en.product.price}</span>
          <span className="text-16 font-bold text-green-800 md:text-18">{formatTaka(price)}</span>
          {oldPrice !== null && oldPrice > price ? (
            <>
              <span className="sr-only">{en.product.oldPrice}</span>
              <del className="text-12 text-subtle md:text-14">{formatTaka(oldPrice)}</del>
            </>
          ) : null}
        </p>

        <div className="relative z-10 mt-auto flex gap-2 pt-3.5">
          {soldOut ? (
            <Button variant="outline" size="card" disabled fullWidth>
              {en.product.outOfStock}
            </Button>
          ) : (
            <>
              <AddToCartButton
                variantId={product.variant.id}
                productName={product.nameEn}
                size="card"
                className="min-w-0 flex-1"
                iconStart={<ShoppingCart size={16} strokeWidth={2} aria-hidden="true" />}
                aria-label={en.product.addToCartNamed(name)}
              />
              {showBuyNow ? (
                <span className="hidden shrink-0 md:@min-[240px]:flex">
                  <AddToCartButton
                    buyNow
                    variantId={product.variant.id}
                    productName={product.nameEn}
                    size="card"
                    variant="accent"
                    aria-label={en.product.buyNowNamed(name)}
                  />
                </span>
              ) : null}
            </>
          )}
        </div>

        {flashSale ? <SoldBar percent={flashSale.soldPercent} /> : null}
      </div>
    </article>
  );
}

/** "Sold 72% · Limited stock" with an orange bar, under the button of a flash-sale card (PDF 01). */
function SoldBar({ percent }: { percent: number }) {
  const value = Math.min(100, Math.max(0, percent));
  return (
    <div className="mt-2.5">
      <p className="flex justify-between gap-2 text-12 text-muted">
        <span>{en.product.soldPercent(value)}</span>
        <span>{en.product.limitedStock}</span>
      </p>
      <div aria-hidden="true" className="mt-0.5 h-2 overflow-hidden rounded-pill bg-sand">
        <div className="h-full rounded-pill bg-orange" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
