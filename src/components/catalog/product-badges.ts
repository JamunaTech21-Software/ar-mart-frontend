import type { ProductBadgeKind } from "@/components/ui";
import type { ProductSummary } from "@/lib/api/product-types";

/** At most two badges on a product photo: the discount first, then the product's flags in this order. */
export function photoBadges(
  product: Pick<ProductSummary, "allowPreorder" | "badges">,
  discountPercent: number | null,
): ProductBadgeKind[] {
  const { hotDeal, bestSeller, newArrival } = product.badges;
  const kinds: Array<ProductBadgeKind | false> = [
    Boolean(discountPercent) && "discount",
    product.allowPreorder && "preOrder",
    hotDeal && "hotDeal",
    bestSeller && "bestSeller",
    newArrival && "newArrival",
  ];
  return kinds.filter((kind) => kind !== false).slice(0, 2);
}
