"use client";

import { useState } from "react";
import { Leaf, MessageCircle, ShoppingCart } from "lucide-react";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { photoBadges } from "@/components/catalog/product-badges";
import { WishlistButton } from "@/components/catalog/WishlistButton";
import { Button, buttonClasses, Chip, InfoIcon, ProductBadge, QuantityStepper, RatingStars } from "@/components/ui";
import { en } from "@/i18n/en";
import type { ProductDetail, ProductVariant } from "@/lib/api/product-types";
import type { DeliveryHighlight } from "@/lib/api/shell-types";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/format";
import { currentPrice, defaultVariant, whatsappOrderHref } from "@/lib/product";
import { ProductGallery } from "./ProductGallery";

const t = en.productPage;

type ProductOverviewProps = {
  product: ProductDetail;
  whatsappUrl: string | null;
  deliveryHighlights: DeliveryHighlight[];
  /** The order buttons are shown but do nothing. */
  preview: boolean;
};

/**
 * Top of the product page (PDF 03): photos on the left, everything needed to order on the right.
 * The chosen size sets the price, the discount, the SKU and the stock.
 */
export function ProductOverview({ product, whatsappUrl, deliveryHighlights, preview }: ProductOverviewProps) {
  const [variantId, setVariantId] = useState(defaultVariant(product)?.id);
  const [quantity, setQuantity] = useState(1);
  const variant = product.variants.find((v) => v.id === variantId) ?? defaultVariant(product);
  const discountPercent = variant ? currentPrice(variant).discountPercent : null;
  const { average, count } = product.rating;
  const facts = [
    count > 0 ? `${average} · ${t.reviewCount(count)}` : t.noReviews,
    ...(product.soldCount > 0 ? [t.sold(product.soldCount)] : []),
  ];

  return (
    <div className="grid gap-5 md:grid-cols-2 md:gap-6 xl:gap-10">
      <ProductGallery
        images={product.images}
        name={product.nameEn}
        badges={photoBadges(product, discountPercent).map((kind) => (
          <ProductBadge key={kind} kind={kind} percent={discountPercent ?? undefined} />
        ))}
      />

      <div className="min-w-0">
        {product.badges.pureNatural ? (
          <ProductBadge
            kind="pureNatural"
            icon={<Leaf size={13} strokeWidth={2} aria-hidden="true" />}
            className="mb-2 md:mb-[13px]"
          />
        ) : null}
        <h1 className="text-22 font-bold text-ink md:text-28">
          {product.nameEn}{" "}
          <span lang="bn" className="font-sans text-16 font-normal text-muted md:text-20">
            · {product.nameBn}
          </span>
        </h1>

        <p className="mt-2.5 flex flex-wrap items-center gap-x-2.5 text-14 text-muted md:mt-[21px]">
          {count > 0 ? <RatingStars average={average} /> : null}
          <span>{facts.join(" · ")}</span>
        </p>

        {variant ? <PriceLine variant={variant} /> : null}

        {product.shortDescriptionEn ? (
          <p className="mt-[11px] text-15 leading-6 text-muted">{product.shortDescriptionEn}</p>
        ) : null}

        {variant ? (
          <>
            <p id="variant-label" className="mt-3.5 text-14 font-semibold text-ink">
              {t.selectWeight}
            </p>
            <div role="group" aria-labelledby="variant-label" className="mt-2 flex flex-wrap gap-2 max-md:gap-y-2.5">
              {product.variants.map((v) => (
                <Chip
                  key={v.id}
                  selected={v.id === variant.id}
                  onClick={() => setVariantId(v.id)}
                  // 44px touch target around the 34px chip.
                  className="relative before:absolute before:inset-x-0 before:-inset-y-[5px]"
                >
                  {v.labelEn} · {formatTaka(currentPrice(v).price)}
                </Chip>
              ))}
            </div>
            <div inert={preview}>
              <OrderButtons product={product} variant={variant} quantity={quantity} onQuantityChange={setQuantity} />
              {whatsappUrl ? (
                <a
                  href={whatsappOrderHref(whatsappUrl, product, variant, quantity)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses({ variant: "whatsapp", fullWidth: true, className: "mt-3.5" })}
                >
                  <MessageCircle size={16} strokeWidth={2} aria-hidden="true" />
                  {t.orderOnWhatsapp}
                </a>
              ) : null}
            </div>
          </>
        ) : null}

        {deliveryHighlights.length > 0 ? <DeliveryBox items={deliveryHighlights} /> : null}

        {variant ? (
          <p className="mt-3 text-14 text-muted" aria-live="polite">
            {t.sku(variant.sku)} · {t.category(product.breadcrumb.map((c) => c.nameEn).join(", "))} · {t.stock}{" "}
            <StockLabel product={product} variant={variant} />
          </p>
        ) : null}
      </div>
    </div>
  );
}

function PriceLine({ variant }: { variant: ProductVariant }) {
  const { price, compareAtPrice, discountPercent } = currentPrice(variant);
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-2.5 font-display md:mt-[13px]">
      <span className="sr-only">{en.product.price}</span>
      <span className="text-28 leading-9 font-bold text-green-800">{formatTaka(price)}</span>
      {compareAtPrice !== null && compareAtPrice > price ? (
        <>
          <span className="sr-only">{en.product.oldPrice}</span>
          <del className="text-15 text-subtle">{formatTaka(compareAtPrice)}</del>
        </>
      ) : null}
      {discountPercent ? (
        <span className="inline-flex h-5 items-center rounded-badge bg-peach-50 px-1.5 text-13 leading-none font-semibold text-rust">
          {t.save(discountPercent)}
        </span>
      ) : null}
    </p>
  );
}

function OrderButtons({
  product,
  variant,
  quantity,
  onQuantityChange,
}: {
  product: ProductDetail;
  variant: ProductVariant;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
}) {
  // A pre-order product can still be ordered when its stock is zero.
  const soldOut = variant.stockStatus === "OUT_OF_STOCK" && !product.allowPreorder;
  // One row as in the PDF; below 1280px the two big buttons take a row of their own.
  const big = "min-w-0 flex-1 max-xl:order-1";
  const half = cn(big, "max-xl:basis-[calc(50%-6px)]");
  return (
    <div className="mt-5 flex flex-wrap gap-3">
      <QuantityStepper size="lg" value={quantity} onChange={onQuantityChange} disabled={soldOut} />
      {soldOut ? (
        <Button size="lg" disabled className={cn(big, "max-xl:basis-full")}>
          {en.product.outOfStock}
        </Button>
      ) : (
        <>
          <AddToCartButton
            variantId={variant.id}
            quantity={quantity}
            productName={product.nameEn}
            size="lg"
            className={half}
            iconStart={<ShoppingCart size={18} strokeWidth={2} aria-hidden="true" />}
          />
          <AddToCartButton
            buyNow
            variantId={variant.id}
            quantity={quantity}
            productName={product.nameEn}
            size="lg"
            variant="accent"
            className={half}
          />
        </>
      )}
      <WishlistButton
        productId={product.id}
        name={product.nameEn}
        iconSize={16}
        idleClass="text-ink"
        className="inline-flex size-[52px] shrink-0 items-center justify-center rounded-lg border border-border bg-white hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      />
    </div>
  );
}

function DeliveryBox({ items }: { items: DeliveryHighlight[] }) {
  return (
    <ul className="mt-3.5 grid grid-cols-2 gap-x-3.5 gap-y-3 rounded-card border border-green-100 bg-green-50 px-3.5 py-4 md:px-5">
      {items.map((item) => (
        <li key={item.titleEn} className="flex items-center gap-2.5">
          <InfoIcon name={item.icon} size={17} strokeWidth={2} className="shrink-0 text-ink" />
          <span className="min-w-0">
            <span className="block text-15 leading-[22px] font-semibold text-ink">{item.titleEn}</span>
            <span className="block text-14 leading-[22px] text-muted">{item.textEn}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function StockLabel({ product, variant }: { product: ProductDetail; variant: ProductVariant }) {
  if (variant.stockStatus === "OUT_OF_STOCK") {
    return product.allowPreorder ? (
      <span className="font-bold text-badge-preorder-text">{en.badge.preOrder}</span>
    ) : (
      <span className="font-bold text-red">{en.product.outOfStock}</span>
    );
  }
  return variant.stockStatus === "LOW_STOCK" ? (
    <span className="font-bold text-rust">{en.product.limitedStock}</span>
  ) : (
    <span className="font-bold text-green-800">{t.inStock}</span>
  );
}
