"use client";

import type { ReactNode } from "react";
import { Checkbox, Chip } from "@/components/ui";
import { en } from "@/i18n/en";
import type { ProductFacets } from "@/lib/api/listing-types";
import { useListing } from "./ListingProvider";
import { PriceFilter } from "./PriceFilter";

const t = en.listing;

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

/** The filter boxes: category, price, weight and other (PDF 02). Used in the sidebar and the drawer. */
export function FilterPanel({ facets, hideOnOffer = false }: { facets: ProductFacets; hideOnOffer?: boolean }) {
  const { filters, apply } = useListing();

  return (
    <div className="flex flex-col gap-[17px]">
      {facets.categories.length > 0 ? (
        <Box title={t.category}>
          {facets.categories.map((c) => (
            <CheckRow
              key={c.slug}
              label={c.nameEn}
              count={c.count}
              checked={filters.subcategory.includes(c.slug)}
              onChange={() => apply({ subcategory: toggle(filters.subcategory, c.slug) })}
            />
          ))}
        </Box>
      ) : null}

      {facets.price ? (
        <Box title={t.price}>
          <PriceFilter bounds={facets.price} />
        </Box>
      ) : null}

      {facets.weights.length > 0 ? (
        <Box title={t.weight}>
          <div className="mt-[13px] flex flex-wrap gap-2">
            {facets.weights.map((w) => {
              const selected = filters.weight.includes(w.grams);
              return (
                <Chip
                  key={w.grams}
                  selected={selected}
                  disabled={w.count === 0 && !selected}
                  className="disabled:pointer-events-none disabled:opacity-50"
                  onClick={() => apply({ weight: toggle(filters.weight, w.grams) })}
                >
                  {w.labelEn}
                </Chip>
              );
            })}
          </div>
        </Box>
      ) : null}

      <Box title={t.other}>
        <CheckRow
          label={t.inStock}
          count={facets.inStock}
          checked={filters.inStock}
          onChange={() => apply({ inStock: !filters.inStock })}
        />
        {hideOnOffer ? null : (
          <CheckRow
            label={t.onOffer}
            count={facets.onOffer}
            checked={filters.onOffer}
            onChange={() => apply({ onOffer: !filters.onOffer })}
          />
        )}
        <CheckRow
          label={t.rating4}
          count={facets.rating4Plus}
          checked={filters.minRating !== null}
          onChange={() => apply({ minRating: filters.minRating === null ? 4 : null })}
        />
      </Box>
    </div>
  );
}

function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-card border border-border bg-white p-[18px]">
      <h2 className="text-18 leading-[25px] font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}

function CheckRow({
  label,
  count,
  checked,
  onChange,
}: {
  label: string;
  count: number;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex h-11 items-center justify-between gap-3 first-of-type:mt-2.5 lg:h-8">
      <Checkbox label={label} checked={checked} onChange={onChange} className="h-full flex-1" />
      <span className="text-14 text-muted tabular-nums">{count}</span>
    </div>
  );
}
