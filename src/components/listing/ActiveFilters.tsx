"use client";

import { X } from "lucide-react";
import { Chip } from "@/components/ui";
import { en } from "@/i18n/en";
import type { ProductFacets } from "@/lib/api/listing-types";
import { formatTaka } from "@/lib/format";
import type { ListingFilters } from "@/lib/listing";
import { useListing } from "./ListingProvider";

const t = en.listing;

type ActiveFilter = { key: string; label: string; remove: Partial<ListingFilters> };

function priceLabel(min: number | null, max: number | null): string {
  if (min !== null && max !== null) return `${formatTaka(min)} – ${formatTaka(max)}`;
  return min !== null ? t.priceFrom(formatTaka(min)) : t.priceUpTo(formatTaka(max ?? 0));
}

/** The filters in use, in sidebar order. `categoryName` is the category picked in the header search. */
export function activeFilters(f: ListingFilters, facets: ProductFacets, categoryName?: string): ActiveFilter[] {
  return [
    ...(f.category ? [{ key: "category", label: categoryName ?? f.category, remove: { category: "", subcategory: [] } }] : []),
    ...facets.categories
      .filter((c) => f.subcategory.includes(c.slug))
      .map((c) => ({
        key: c.slug,
        label: c.nameEn,
        remove: { subcategory: f.subcategory.filter((slug) => slug !== c.slug) },
      })),
    ...(f.minPrice !== null || f.maxPrice !== null
      ? [{ key: "price", label: priceLabel(f.minPrice, f.maxPrice), remove: { minPrice: null, maxPrice: null } }]
      : []),
    ...f.weight.map((grams) => ({
      key: `w${grams}`,
      label: facets.weights.find((w) => w.grams === grams)?.labelEn ?? `${grams}g`,
      remove: { weight: f.weight.filter((g) => g !== grams) },
    })),
    ...(f.inStock ? [{ key: "inStock", label: t.inStock, remove: { inStock: false } }] : []),
    ...(f.onOffer ? [{ key: "onOffer", label: t.onOffer, remove: { onOffer: false } }] : []),
    ...(f.minRating !== null ? [{ key: "rating", label: t.rating4, remove: { minRating: null } }] : []),
  ];
}

/** Green chips with a cross, and "Clear all" (PDF 02). */
export function ActiveFilters({ facets, categoryName }: { facets: ProductFacets; categoryName?: string }) {
  const { filters, apply, clear } = useListing();
  const active = activeFilters(filters, facets, categoryName);
  if (active.length === 0) return null;

  return (
    <ul aria-label={t.activeFilters} className="mt-3 flex flex-wrap items-center gap-2">
      {active.map((item) => (
        <li key={item.key}>
          <Chip selected aria-label={t.removeFilter(item.label)} onClick={() => apply(item.remove)} className="gap-2">
            {item.label}
            <X size={15} strokeWidth={2} aria-hidden="true" />
          </Chip>
        </li>
      ))}
      <li>
        <button
          type="button"
          onClick={clear}
          className="h-[34px] px-1 text-14 font-semibold text-green-800 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          {t.clearAll}
        </button>
      </li>
    </ul>
  );
}
