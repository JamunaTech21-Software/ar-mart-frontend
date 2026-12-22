import { en } from "@/i18n/en";
import type { AdminProduct, AdminProductFormSize } from "@/lib/api/admin-types";

/* What the product form holds (PDF 16). One state for the whole form, because saving is one request. */

/** A size while it is edited: numbers are text, as somebody types them. */
export type FormSize = Pick<AdminProductFormSize, "id" | "labelBn" | "labelEn" | "sku" | "isDefault"> & {
  /** Stays the same while the size is edited; new sizes have no id yet. */
  key: string;
  weightGrams: string;
  price: string;
  compareAtPrice: string;
  costPrice: string;
  stock: string;
  lowStockThreshold: string;
};
export type SizeField = Exclude<keyof FormSize, "id" | "key" | "isDefault">;
/** In the order of the dialog. */
export const SIZE_FIELDS: readonly SizeField[] = [
  "labelBn",
  "labelEn",
  "weightGrams",
  "sku",
  "price",
  "compareAtPrice",
  "costPrice",
  "stock",
  "lowStockThreshold",
];
/** The same limit as in the API. */
export const MAX_SIZES = 20;

export type ProductValues = Omit<
  AdminProduct,
  "id" | "categoryId" | "missing" | "publishedAt" | "updatedAt" | "sizes"
> & {
  categoryId: number | null;
  sizes: FormSize[];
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

const asText = (n: number | null) => (n === null ? "" : String(n));
const asNumber = (text: string) => (text === "" ? null : Number(text));

const formSize = (s: AdminProductFormSize): FormSize => ({
  key: `size-${s.id}`,
  id: s.id,
  labelBn: s.labelBn,
  labelEn: s.labelEn,
  weightGrams: asText(s.weightGrams),
  sku: s.sku,
  price: asText(s.price),
  compareAtPrice: asText(s.compareAtPrice),
  costPrice: asText(s.costPrice),
  stock: asText(s.stock),
  lowStockThreshold: asText(s.lowStockThreshold),
  isDefault: s.isDefault,
});

let newSizes = 0;
export const newSize = (isDefault: boolean): FormSize => ({
  key: `new-${(newSizes += 1)}`,
  id: null,
  labelBn: "",
  labelEn: "",
  weightGrams: "",
  sku: "",
  price: "",
  compareAtPrice: "",
  costPrice: "",
  stock: "0",
  // The limit the API uses when none is given.
  lowStockThreshold: "20",
  isDefault,
});

/** null: a new product. */
export function valuesOf(product: AdminProduct | null): ProductValues {
  if (!product) return EMPTY;
  const keys = Object.keys(EMPTY) as (keyof ProductValues)[];
  const source: ProductValues = { ...product, sizes: product.sizes.map(formSize) };
  return Object.fromEntries(keys.map((key) => [key, source[key]])) as ProductValues;
}

/** Body of POST and PUT /admin/products. `slug` null: the API makes one from the English name. */
export function requestBody(values: ProductValues, slug: string | null, product: AdminProduct | null) {
  const stockBefore = new Map(product?.sizes.map((s) => [s.id, s.stock]));
  return {
    ...values,
    slug: slug ?? undefined,
    images: values.images.map((image) => image.path),
    sizes: values.sizes.map((s) => ({
      id: s.id,
      labelBn: s.labelBn,
      labelEn: s.labelEn,
      weightGrams: asNumber(s.weightGrams),
      sku: s.sku,
      price: asNumber(s.price),
      compareAtPrice: asNumber(s.compareAtPrice),
      costPrice: asNumber(s.costPrice),
      stock: asNumber(s.stock),
      // Only the difference is applied, so units sold while the form was open are not lost.
      stockBefore: stockBefore.get(s.id),
      lowStockThreshold: asNumber(s.lowStockThreshold),
      isDefault: s.isDefault,
    })),
    updatedAt: product?.updatedAt,
  };
}

/** What somebody types into a number field: Bangla digits count too, everything else is left out. */
export const typedNumber = (text: string): string =>
  text.replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6)).replace(/[^\d.]/g, "");

const MONEY = /^\d+(\.\d{1,2})?$/;
const UNITS = /^\d+$/;

/** What is wrong with a size before it is sent. The API checks the rest. */
export function sizeErrors(s: FormSize): Partial<Record<SizeField, string>> {
  const t = en.admin.products.form.sizes.errors;
  const found: Partial<Record<SizeField, string>> = {};
  for (const field of ["price", "compareAtPrice", "costPrice"] as const) {
    if (s[field] && !MONEY.test(s[field])) found[field] = t.money;
  }
  for (const field of ["weightGrams", "stock", "lowStockThreshold"] as const) {
    if (s[field] && !UNITS.test(s[field])) found[field] = t.units;
  }
  for (const field of ["labelBn", "labelEn", "sku", "price", "stock", "lowStockThreshold"] as const) {
    if (!s[field].trim()) found[field] = t.needed;
  }
  if (!found.price && !found.compareAtPrice && s.compareAtPrice && Number(s.compareAtPrice) <= Number(s.price)) {
    found.compareAtPrice = t.compareAt;
  }
  return found;
}

/** Name of the error of a size field in the form: rows can move, so it has the key and not the position. */
export const sizeErrorKey = (key: string, field: SizeField) => `sizes.${key}.${field}`;

/** Puts a size in its place. A new one goes before the first heavier one, so the shop lists 100g, 250g, 1kg. */
export function withSize(sizes: FormSize[], size: FormSize): FormSize[] {
  const others = size.isDefault ? sizes.map((s) => ({ ...s, isDefault: false })) : sizes;
  if (others.some((s) => s.key === size.key)) return others.map((s) => (s.key === size.key ? size : s));
  const heavier = size.weightGrams
    ? others.findIndex((s) => s.weightGrams !== "" && Number(s.weightGrams) > Number(size.weightGrams))
    : -1;
  return heavier < 0 ? [...others, size] : [...others.slice(0, heavier), size, ...others.slice(heavier)];
}

/** One size is always the default one. */
export function withoutSize(sizes: FormSize[], key: string): FormSize[] {
  const left = sizes.filter((s) => s.key !== key);
  return left.some((s) => s.isDefault) ? left : left.map((s, i) => ({ ...s, isDefault: i === 0 }));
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
