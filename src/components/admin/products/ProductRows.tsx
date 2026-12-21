"use client";

import Image from "next/image";
import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import { Checkbox, IconButton, StatusPill, Toggle } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { AdminProductRow, AdminProductSize } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/format";

const t = en.admin.products;

/**
 * Columns as measured in PDF 15. Below 1280px there is less room, so the SKU goes under the name.
 * Phones show a block for each product.
 */
const columns =
  "md:grid md:items-center md:grid-cols-[52px_minmax(0,1fr)_80px_70px_122px_16px_84px_88px] " +
  "xl:grid-cols-[68px_minmax(0,1fr)_108px_88px_63px_145px_33px_109px_96px]";

type ProductRowsProps = {
  rows: AdminProductRow[];
  /** Why a product is in the list can be another size than the one shown: its stock, or its SKU. */
  stockFilter: string;
  search: string;
  selected: ReadonlySet<number>;
  busyId: number | null;
  onSelect: (ids: number[], on: boolean) => void;
  onPublish: (product: AdminProductRow, publish: boolean) => void;
  onDelete: (product: AdminProductRow) => void;
};

export const productName = (p: Pick<AdminProductRow, "nameBn" | "nameEn" | "slug">) => p.nameEn || p.nameBn || p.slug;

export function ProductRows(props: ProductRowsProps) {
  const { rows, selected, onSelect } = props;
  const ids = rows.map((r) => r.id);
  const some = ids.some((id) => selected.has(id));
  const all = ids.length > 0 && ids.every((id) => selected.has(id));

  return (
    <div role="table" aria-label={t.title}>
      <div role="rowgroup">
        <div
          role="row"
          className={cn(
            columns,
            "flex h-[46px] items-center border-y border-border bg-sand text-12 font-semibold tracking-[0.06em] whitespace-nowrap text-muted uppercase",
          )}
        >
          <span role="columnheader" className="flex pl-[19px]">
            <Checkbox
              compact
              checked={all}
              indeterminate={some && !all}
              onChange={() => onSelect(ids, !all)}
              // Phones have no column titles, so the text is visible there.
              label={<span className="text-14 font-medium tracking-normal normal-case md:sr-only">{t.selectAll}</span>}
            />
          </span>
          <span role="columnheader" className="max-md:hidden">
            {t.columns.product}
          </span>
          <span role="columnheader" className="max-xl:hidden">
            {t.columns.sku}
          </span>
          <span role="columnheader" className="max-md:hidden">
            {t.columns.category}
          </span>
          <span role="columnheader" className="text-right max-md:hidden">
            {t.columns.price}
          </span>
          <span role="columnheader" className="text-right max-md:hidden">
            {t.columns.stock}
          </span>
          <span role="presentation" className="max-md:hidden" />
          <span role="columnheader" className="max-md:hidden">
            {t.columns.published}
          </span>
          <span role="columnheader" className="max-md:hidden">
            <span className="sr-only">{t.columns.actions}</span>
          </span>
        </div>
      </div>
      <div role="rowgroup">
        {rows.map((product) => (
          <Row key={product.id} {...props} product={product} />
        ))}
      </div>
    </div>
  );
}

function Row({ product: p, stockFilter, search, selected, busyId, onSelect, onPublish, onDelete }: ProductRowsProps & { product: AdminProductRow }) {
  const size = p.sizes.at(0);
  const name = productName(p);
  const category = (p.category.parent ?? p.category).nameEn;
  const reasons = otherSizes(p, stockFilter, search);

  return (
    <div
      role="row"
      className={cn(
        columns,
        "relative min-h-[69px] border-b border-border py-3 pr-3 pl-12 md:p-0",
        selected.has(p.id) ? "bg-green-50" : "bg-white",
      )}
    >
      <div role="cell" className="flex max-md:absolute max-md:top-[27px] max-md:left-[19px] md:pl-[19px]">
        <Checkbox
          compact
          checked={selected.has(p.id)}
          onChange={(e) => onSelect([p.id], e.target.checked)}
          label={<span className="sr-only">{t.select(name)}</span>}
          className="relative before:absolute before:-inset-[15px]"
        />
      </div>
      <div role="cell" className="flex min-w-0 items-center gap-3 pr-3 md:py-2">
        <span className="relative size-11 shrink-0 overflow-hidden rounded-md border border-border bg-sand">
          {p.imageUrl ? <Image src={p.imageUrl} alt="" fill sizes="44px" className="object-cover" /> : null}
        </span>
        <span className="min-w-0 break-words">
          <span lang="bn" className="block text-14 leading-5 font-semibold text-ink">
            {p.nameBn || "—"}
          </span>
          <span className="block text-13 leading-5 text-muted">{[p.nameEn, size?.labelEn].filter(Boolean).join(" · ")}</span>
          <span className="block text-13 leading-5 text-muted xl:hidden">
            {size?.sku}
            <span className="md:hidden">
              {size ? " · " : ""}
              {category}
            </span>
          </span>
          {reasons.map((s) => (
            <span key={s.id} className="block text-13 leading-5 text-rust">
              {s.text}
            </span>
          ))}
        </span>
      </div>
      <div role="cell" className="min-w-0 pr-2 text-13 break-words text-muted max-xl:hidden">
        {size?.sku ?? "—"}
      </div>
      <div role="cell" className="min-w-0 pr-2 text-14 leading-5 break-words text-ink max-md:hidden">
        {category}
      </div>
      {/* Phones: a line with price and stock, then one with the switch and the buttons. */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 md:contents">
        <div role="cell" className="font-display text-14 leading-5 font-semibold text-ink md:text-right">
          {size ? formatTaka(size.price) : "—"}
          {size?.compareAtPrice ? (
            <span className="font-normal text-muted line-through max-md:ml-1.5 md:block md:text-13">
              <span className="sr-only">{en.product.oldPrice} </span>
              {formatTaka(size.compareAtPrice)}
            </span>
          ) : null}
        </div>
        <div role="cell" className="flex md:justify-end">
          {size ? <Stock size={size} /> : "—"}
        </div>
        <span role="presentation" className="max-md:hidden" />
        <span role="presentation" className="w-full md:hidden" />
        <div role="cell" className="flex">
          <Toggle
            checked={p.status === "PUBLISHED"}
            onCheckedChange={(on) => {
              if (busyId === null) onPublish(p, on);
            }}
            aria-busy={busyId === p.id}
            aria-label={t.published(name)}
            // Phones have no column titles.
            label={<span className="text-14 md:hidden">{t.columns.published}</span>}
            className="relative before:absolute before:-inset-x-1 before:-inset-y-[11px]"
          />
        </div>
        <div role="cell" className="flex gap-1 max-md:ml-auto max-md:gap-2.5">
          <Link
            href={routes.adminProduct(p.id)}
            aria-label={t.edit(name)}
            className="relative inline-flex size-[34px] items-center justify-center rounded-md border border-border bg-white text-ink before:absolute before:-inset-[5px] hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Pencil size={14} strokeWidth={2} aria-hidden="true" />
          </Link>
          <IconButton
            size="sm"
            label={t.delete(name)}
            icon={<Trash2 size={14} strokeWidth={2} aria-hidden="true" />}
            onClick={() => onDelete(p)}
          />
        </div>
      </div>
    </div>
  );
}

/** "142", a yellow "18 · Low" or a red "Out of stock" (PDF 15). */
function Stock({ size }: { size: AdminProductSize }) {
  if (size.stockStatus === "LOW_STOCK") return <StatusPill status="pending" label={t.low(size.stock)} />;
  if (size.stockStatus === "OUT_OF_STOCK") return <StatusPill status="cancelled" label={en.product.outOfStock} />;
  return (
    <span className="font-display text-14 font-semibold text-ink">
      <span className="font-sans font-normal text-muted md:hidden">{t.columns.stock}: </span>
      {size.stock}
    </span>
  );
}

/** Lines such as "1kg: 14 · Low", when another size than the one in the row was found. */
function otherSizes(p: AdminProductRow, stockFilter: string, search: string): { id: number; text: string }[] {
  const others = p.sizes.slice(1);
  if (stockFilter === "LOW_STOCK" || stockFilter === "OUT_OF_STOCK") {
    return others
      .filter((s) => s.stockStatus === stockFilter)
      .map((s) => ({
        id: s.id,
        text: `${s.labelEn}: ${stockFilter === "LOW_STOCK" ? t.low(s.stock) : en.product.outOfStock}`,
      }));
  }
  const shown = `${p.nameBn} ${p.nameEn} ${p.sizes.at(0)?.sku ?? ""}`.toLowerCase();
  const words = search.toLowerCase().split(/\s+/).filter((word) => word && !shown.includes(word));
  return others
    .filter((s) => words.some((word) => s.sku.toLowerCase().includes(word)))
    .map((s) => ({ id: s.id, text: `${s.labelEn}: ${s.sku}` }));
}
