"use client";

import { useId } from "react";
import { Select } from "@/components/ui";
import { en } from "@/i18n/en";
import { PRODUCT_SORTS, type ProductSort } from "@/lib/api/listing-types";
import { useListing } from "./ListingProvider";

const t = en.listing;

/** "Sort by" (PDF 02). "Relevance" is offered only for a search, where it is the default. */
export function SortSelect() {
  const { filters, apply } = useListing();
  const id = useId();
  const standard: ProductSort = filters.q ? "relevance" : "popular";
  const options = PRODUCT_SORTS.filter((s) => s !== "relevance" || filters.q);

  return (
    <div className="flex min-w-0 items-center gap-2.5 max-md:flex-1">
      <label htmlFor={id} className="shrink-0 text-14 text-muted max-md:sr-only">
        {t.sortBy}
      </label>
      <Select
        id={id}
        value={filters.sort && options.includes(filters.sort) ? filters.sort : standard}
        onChange={(e) => {
          const sort = e.target.value as ProductSort;
          apply({ sort: sort === standard ? null : sort });
        }}
        className="w-full md:w-[200px] [&_select]:h-11 lg:[&_select]:h-10"
      >
        {options.map((s) => (
          <option key={s} value={s}>
            {t.sort[s]}
          </option>
        ))}
      </Select>
    </div>
  );
}
