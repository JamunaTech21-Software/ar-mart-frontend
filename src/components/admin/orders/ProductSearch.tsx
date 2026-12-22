"use client";

import Image from "next/image";
import { useEffect, useId, useState, type KeyboardEvent } from "react";
import { Search } from "lucide-react";
import { TextInput } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, ClientErrorCode, isApiError } from "@/lib/api";
import type { AdminProductRow, AdminProductSize } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/format";

const t = en.admin.manual;

/** One size of a published product: what a line of the order is made of. */
export type PickedSize = {
  variantId: number;
  sku: string;
  nameBn: string;
  nameEn: string;
  labelEn: string;
  imageUrl: string | null;
  price: number;
};

type Option = { product: AdminProductRow; size: AdminProductSize };
type Found = { q: string; options: Option[]; failed: string | null };

/**
 * "Add a product" (AM-120, not drawn in the PDF): a combobox of every size of the published products
 * that match. ↑ ↓ choose, Enter adds and keeps the cursor here for the next product.
 */
export function ProductSearch({ onPick, error }: { onPick: (size: PickedSize) => void; error?: string }) {
  const listId = useId();
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [active, setActive] = useState(0);
  const query = q.trim();

  useEffect(() => {
    if (query.length < 2) return;
    const mine = new AbortController();
    // Waits until the typing stops.
    const timer = setTimeout(() => {
      api
        .get<AdminProductRow[]>("/admin/products", { query: { status: "PUBLISHED", q: query, limit: 8 }, signal: mine.signal })
        .then(({ data }) => {
          const options = data.flatMap((product) => product.sizes.map((size) => ({ product, size })));
          setFound({ q: query, options, failed: null });
          // A typed or scanned SKU chooses its own size.
          setActive(Math.max(0, options.findIndex((o) => o.size.sku.toLowerCase() === query.toLowerCase())));
        })
        .catch((err: unknown) => {
          if (mine.signal.aborted || (isApiError(err) && err.code === ClientErrorCode.ABORTED)) return;
          setFound({ q: query, options: [], failed: adminErrorMessage(err) });
        });
    }, 200);
    return () => {
      clearTimeout(timer);
      mine.abort();
    };
  }, [query]);

  const open = query.length >= 2;
  const current = found?.q === query ? found : null;
  const options = current?.options ?? [];

  function pick({ product, size }: Option) {
    onPick({
      variantId: size.id,
      sku: size.sku,
      nameBn: product.nameBn,
      nameEn: product.nameEn,
      labelEn: size.labelEn,
      imageUrl: product.imageUrl,
      price: size.price,
    });
    setQ("");
    setFound(null);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      // Never sends the order form from here.
      e.preventDefault();
      if (options[active]) pick(options[active]);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (options.length === 0) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + options.length) % options.length);
    } else if (e.key === "Escape" && q) {
      e.preventDefault();
      setQ("");
    }
  }

  const optionId = (i: number) => `${listId}-${i}`;
  return (
    <div>
      <TextInput
        label={t.searchLabel}
        compact
        icon={<Search size={16} strokeWidth={2} aria-hidden="true" />}
        placeholder={t.search}
        autoComplete="off"
        role="combobox"
        aria-expanded={open && options.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && options[active] ? optionId(active) : undefined}
        hint={t.searchHint}
        error={error}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={onKeyDown}
      />
      {open ? (
        <div className="mt-2 overflow-hidden rounded-md border border-border">
          {!current ? (
            <p role="status" className="px-3.5 py-3 text-14 text-muted">
              {t.searching}
            </p>
          ) : current.failed ? (
            <p role="alert" className="px-3.5 py-3 text-14 text-error">
              {current.failed}
            </p>
          ) : options.length === 0 ? (
            <p role="status" className="px-3.5 py-3 text-14 text-muted">
              {t.noMatch}
            </p>
          ) : null}
          <div id={listId} role="listbox" aria-label={t.searchLabel} className="max-h-[296px] overflow-y-auto">
            {options.map((option, i) => {
              const { product, size } = option;
              const out = size.stockStatus === "OUT_OF_STOCK";
              return (
                <div
                  key={size.id}
                  id={optionId(i)}
                  role="option"
                  aria-selected={i === active}
                  // Keeps the cursor in the search field.
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(option)}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 border-b border-border px-3.5 py-2 last:border-b-0",
                    i === active ? "bg-green-50" : "bg-white",
                  )}
                >
                  <span className="relative size-9 shrink-0 overflow-hidden rounded-sm border border-border bg-sand">
                    {product.imageUrl ? <Image src={product.imageUrl} alt="" fill sizes="36px" className="object-cover" /> : null}
                  </span>
                  <span className="min-w-0 flex-1 break-words">
                    <span className="block text-14 leading-5 font-semibold text-ink">
                      {product.nameEn} · {size.labelEn}
                    </span>
                    <span className="block text-12 leading-5 text-muted">
                      {size.sku} · <span className={out ? "text-error" : undefined}>{out ? t.outOfStock : t.stockLeft(size.stock)}</span>
                    </span>
                  </span>
                  <span className="shrink-0 font-display text-14 font-semibold text-ink">{formatTaka(size.price)}</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
