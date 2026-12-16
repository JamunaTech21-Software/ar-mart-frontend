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

/** One size of a product (GET /products/:slug). */
export type ProductVariant = {
  id: number;
  sku: string;
  labelBn: string;
  labelEn: string;
  weightGrams: number | null;
  price: number;
  compareAtPrice: number | null;
  discountPercent: number | null;
  stockStatus: StockStatus;
  /** Set while this size is in a running flash sale. */
  flashSale: { salePrice: number; discountPercent: number | null; endsAt: string; soldPercent: number } | null;
};

type ProductCategory = { slug: string; nameBn: string; nameEn: string };

/** GET /api/v1/products/:slug (Done comment on AM-27). */
export type ProductDetail = {
  id: number;
  slug: string;
  nameBn: string;
  nameEn: string;
  shortDescriptionBn: string | null;
  shortDescriptionEn: string | null;
  /** Sanitised HTML, like usageBn / usageEn. */
  descriptionBn: string | null;
  descriptionEn: string | null;
  usageBn: string | null;
  usageEn: string | null;
  category: ProductCategory | null;
  /** From the top-level category down to the product's own. */
  breadcrumb: ProductCategory[];
  brand: { name: string; slug: string } | null;
  images: string[];
  badges: ProductSummary["badges"];
  allowPreorder: boolean;
  defaultVariantId: number | null;
  variants: ProductVariant[];
  rating: { average: number; count: number; breakdown: { stars: number; count: number; percent: number }[] };
  soldCount: number;
  seo: { metaTitle: string | null; metaDescription: string | null };
  related: ProductSummary[];
  updatedAt: string;
};

/** GET /api/v1/products/:slug/reviews: approved reviews, newest first. */
export type ProductReview = {
  id: number;
  rating: number;
  body: string | null;
  authorName: string;
  createdAt: string;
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
