/**
 * Product shapes shared by every endpoint that lists products: home, product list,
 * search and related products (Done comment on AM-28, plan.md §5.2). The backend may
 * add fields, never rename or remove them. Amounts are in Taka.
 */

export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

/** A product as shown on a product card (PDF 27). */
export type ProductSummary = {
  id: number;
  slug: string;
  nameBn: string;
  nameEn: string;
  /** Full URL under {API}/uploads, or null when the product has no photo. */
  imageUrl: string | null;
  /** The variant shown on the card; `id` is what add-to-cart sends (Phase 3). */
  variant: {
    id: number;
    sku: string;
    labelBn: string;
    labelEn: string;
    price: number;
    compareAtPrice: number | null;
  };
  discountPercent: number | null;
  stockStatus: StockStatus;
  allowPreorder: boolean;
  badges: {
    newArrival: boolean;
    bestSeller: boolean;
    hotDeal: boolean;
    pureNatural: boolean;
  };
  rating: { average: number; count: number };
  soldCount: number;
};

/** One product in the running flash sale (GET /home, section FLASH_SALE). */
export type FlashSaleItem = {
  product: ProductSummary;
  salePrice: number;
  regularPrice: number;
  discountPercent: number | null;
  soldCount: number;
  quantityLimit: number;
  soldPercent: number;
};
