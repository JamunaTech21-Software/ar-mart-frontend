import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { ProductDetail, ProductVariant } from "@/lib/api/product-types";
import { env } from "@/lib/env";

export const REVIEWS_PER_PAGE = 5;

/** The size that is selected when the page opens. */
export function defaultVariant(product: ProductDetail): ProductVariant | undefined {
  return product.variants.find((v) => v.id === product.defaultVariantId) ?? product.variants[0];
}

/** What one costs now, as in the cart: during a flash sale its price, with the normal price struck through. */
export function currentPrice(variant: ProductVariant): Pick<ProductVariant, "price" | "compareAtPrice" | "discountPercent"> {
  const { flashSale, price } = variant;
  // A sale that is sold out no longer counts.
  if (!flashSale || flashSale.soldPercent >= 100 || flashSale.salePrice >= price) return variant;
  return { price: flashSale.salePrice, compareAtPrice: price, discountPercent: flashSale.discountPercent };
}

/** WhatsApp chat with the order already typed in. */
export function whatsappOrderHref(
  whatsappUrl: string,
  product: ProductDetail,
  variant: ProductVariant,
  quantity: number,
): string {
  const name = en.product.cardTitle(product.nameEn, variant.labelEn);
  return `${whatsappUrl}?text=${encodeURIComponent(en.productPage.whatsappMessage(name, quantity, variant.sku))}`;
}

/** schema.org Product, with one offer per size. */
export function productJsonLd(product: ProductDetail) {
  const url = new URL(routes.product(product.slug), env.siteUrl).toString();
  const availability = (v: ProductVariant) => {
    if (v.stockStatus !== "OUT_OF_STOCK") return "https://schema.org/InStock";
    return product.allowPreorder ? "https://schema.org/PreOrder" : "https://schema.org/OutOfStock";
  };
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.nameEn,
    alternateName: product.nameBn,
    description: product.shortDescriptionEn ?? undefined,
    image: product.images.length > 0 ? product.images : undefined,
    sku: defaultVariant(product)?.sku,
    category: product.breadcrumb.map((c) => c.nameEn).join(" > ") || undefined,
    brand: product.brand ? { "@type": "Brand", name: product.brand.name } : undefined,
    aggregateRating:
      product.rating.count > 0
        ? { "@type": "AggregateRating", ratingValue: product.rating.average, reviewCount: product.rating.count }
        : undefined,
    offers: product.variants.map((v) => ({
      "@type": "Offer",
      name: v.labelEn,
      sku: v.sku,
      url,
      price: currentPrice(v).price,
      priceCurrency: "BDT",
      availability: availability(v),
      itemCondition: "https://schema.org/NewCondition",
    })),
  };
}
