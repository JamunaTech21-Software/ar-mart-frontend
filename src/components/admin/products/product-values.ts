import type { AdminProduct } from "@/lib/api/admin-types";

/*
 * What the product form holds (PDF 16). One state for the whole form, because saving is one request: the
 * parts of AM-103 (prices, sizes, search engine texts) are in it already and are sent back unchanged.
 */

export type ProductValues = Omit<AdminProduct, "id" | "categoryId" | "missing" | "publishedAt" | "updatedAt"> & {
  categoryId: number | null;
};

const EMPTY: ProductValues = {
  slug: "",
  nameBn: "",
  nameEn: "",
  shortDescriptionBn: null,
  shortDescriptionEn: null,
  descriptionBn: null,
  descriptionEn: null,
  usageBn: null,
  usageEn: null,
  categoryId: null,
  brandId: null,
  tags: [],
  status: "DRAFT",
  showOnHomepage: false,
  allowPreorder: false,
  badges: { newArrival: false, bestSeller: false, hotDeal: false, pureNatural: false },
  metaTitle: null,
  metaDescription: null,
  images: [],
  sizes: [],
};

/** null: a new product. */
export function valuesOf(product: AdminProduct | null): ProductValues {
  if (!product) return EMPTY;
  const keys = Object.keys(EMPTY) as (keyof ProductValues)[];
  return Object.fromEntries(keys.map((key) => [key, product[key]])) as ProductValues;
}

/** Body of POST and PUT /admin/products. `slug` null: the API makes one from the English name. */
export function requestBody(values: ProductValues, slug: string | null, product: AdminProduct | null) {
  const stockBefore = new Map(product?.sizes.map((s) => [s.id, s.stock]));
  return {
    ...values,
    slug: slug ?? undefined,
    images: values.images.map((image) => image.path),
    // Only the difference is applied, so units sold while the form was open are not lost.
    sizes: values.sizes.map((s) => ({ ...s, stockBefore: stockBefore.get(s.id) })),
    updatedAt: product?.updatedAt,
  };
}

/** The same rule as in the API: "Chili Powder" gives "chili-powder". */
export const slugify = (text: string): string =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 190)
    .replace(/^-+|-+$/g, "");
