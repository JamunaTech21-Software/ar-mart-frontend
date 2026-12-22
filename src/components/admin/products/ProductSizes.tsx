"use client";

import { useRef, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Button, IconButton, StatusPill, TextInput } from "@/components/ui";
import { en } from "@/i18n/en";
import { cn } from "@/lib/cn";
import { AdminCard } from "../AdminCard";
import { SizeDialog, sizeFieldNames } from "./SizeDialog";
import {
  MAX_SIZES,
  newSize,
  SIZE_FIELDS,
  sizeErrorKey,
  typedNumber,
  withoutSize,
  withSize,
  type FormSize,
  type SizeField,
} from "./product-values";

const t = en.admin.products.form.sizes;
/** Columns as measured in PDF 16; the last one, with the button for the details, is not in the PDF. */
const columns = "md:grid md:grid-cols-[66px_minmax(0,1fr)_88px_78px_60px_34px] md:gap-x-3.5 md:px-4";
const IN_TABLE: readonly SizeField[] = ["sku", "price", "stock"];

type ProductSizesProps = {
  sizes: FormSize[];
  /** `sizes` for the whole list, and one for each wrong field (sizeErrorKey). */
  errors: Record<string, string>;
  /** `checked`: this size was checked in the dialog, its old messages can go. */
  onChange: (change: (sizes: FormSize[]) => FormSize[], checked?: string) => void;
};

/** Variants & inventory (PDF 16). On phones every size is a block of its own. */
export function ProductSizes({ sizes, errors, onChange }: ProductSizesProps) {
  const [open, setOpen] = useState<FormSize | null>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const full = sizes.length >= MAX_SIZES;

  const edit = (key: string, changes: Partial<FormSize>) =>
    onChange((now) => now.map((s) => (s.key === key ? { ...s, ...changes } : s)));

  return (
    <AdminCard
      title={t.title}
      action={
        <Button
          ref={addRef}
          variant="outline"
          size="sm"
          disabled={full}
          title={full ? t.full(MAX_SIZES) : undefined}
          iconStart={<Plus size={16} strokeWidth={2} aria-hidden="true" />}
          onClick={() => setOpen(newSize(sizes.length === 0))}
          className="relative before:absolute before:inset-x-0 before:-inset-y-[5px]"
        >
          {t.add}
        </Button>
      }
    >
      {sizes.length > 0 ? (
        <div role="table" aria-label={t.title}>
          <div role="rowgroup" className="max-md:sr-only">
            <div
              role="row"
              className={cn(
                columns,
                "h-[41px] items-center border-b border-border bg-sand text-12 font-semibold tracking-[0.06em] whitespace-nowrap text-muted uppercase",
              )}
            >
              <span role="columnheader">{t.columns.weight}</span>
              <span role="columnheader">{t.columns.sku}</span>
              <span role="columnheader" className="text-right">
                {t.columns.price}
              </span>
              <span role="columnheader" className="text-right">
                {t.columns.stock}
              </span>
              <span role="columnheader" className="col-span-2">
                <span className="sr-only">{t.columns.more}</span>
              </span>
            </div>
          </div>
          <div role="rowgroup">
            {sizes.map((size) => (
              <Row
                key={size.key}
                size={size}
                errors={errors}
                onEdit={(changes) => edit(size.key, changes)}
                onOpen={() => setOpen(size)}
              />
            ))}
          </div>
        </div>
      ) : (
        <p className="px-4 py-8 text-center text-14 text-muted md:px-5">{t.empty}</p>
      )}
      {errors.sizes ? (
        <p
          data-error=""
          tabIndex={-1}
          className="border-t border-border px-4 py-3 text-13 text-error outline-none md:px-5"
        >
          {errors.sizes}
        </p>
      ) : null}
      {open ? (
        <SizeDialog
          size={open}
          isNew={!sizes.some((s) => s.key === open.key)}
          errors={errors}
          onClose={() => setOpen(null)}
          onApply={(size) => {
            onChange((now) => withSize(now, size), size.key);
            setOpen(null);
          }}
          onRemove={() => {
            onChange((now) => withoutSize(now, open.key), open.key);
            setOpen(null);
            // The button that opened the dialog is gone with its row.
            requestAnimationFrame(() => addRef.current?.focus());
          }}
        />
      ) : null}
    </AdminCard>
  );
}

type RowProps = {
  size: FormSize;
  errors: Record<string, string>;
  onEdit: (changes: Partial<FormSize>) => void;
  onOpen: () => void;
};

function Row({ size, errors, onEdit, onOpen }: RowProps) {
  const label = size.labelEn || size.labelBn;
  const error = (field: SizeField) => errors[sizeErrorKey(size.key, field)];
  /** Wrong fields that are only in the dialog. The prices of the default size are under "Pricing" too. */
  const hidden = SIZE_FIELDS.filter((field) => {
    const underPricing = size.isDefault && (field === "compareAtPrice" || field === "costPrice");
    return error(field) && !IN_TABLE.includes(field) && !underPricing;
  });
  const field = (name: "sku" | "price" | "stock", className?: string) => (
    <div role="cell" className={cn("min-w-0", className)}>
      <span aria-hidden="true" className="mb-1 block text-13 text-muted md:hidden">
        {t.columns[name]}
      </span>
      <TextInput
        compact
        aria-label={t.field(t.columns[name], label)}
        autoComplete="off"
        inputMode={name === "sku" ? undefined : name === "price" ? "decimal" : "numeric"}
        spellCheck={false}
        maxLength={name === "sku" ? 64 : 10}
        value={size[name]}
        onChange={(e) => onEdit({ [name]: name === "sku" ? e.target.value : typedNumber(e.target.value) })}
        error={error(name)}
        className={cn("md:[&_input]:h-9", name !== "sku" && "[&_input]:text-right")}
      />
    </div>
  );

  return (
    <div role="row" className={cn(columns, "relative border-b border-border px-4 py-3 last:border-b-0 md:items-start")}>
      <div role="cell" className="min-w-0 max-md:pr-32 md:flex md:min-h-9 md:flex-col md:justify-center">
        <span className="block text-14 leading-5 font-bold break-words text-ink">{label}</span>
        {size.isDefault ? <span className="block text-12 leading-4 text-muted">{t.default}</span> : null}
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-2.5 md:contents">
        {field("sku", "max-md:col-span-2")}
        {field("price")}
        {field("stock")}
      </div>
      <div
        role="cell"
        className="flex items-center max-md:absolute max-md:top-4 max-md:right-[62px] md:h-9 md:justify-center"
      >
        <State size={size} />
      </div>
      <div role="cell" className="max-md:absolute max-md:top-3 max-md:right-4">
        <IconButton
          size="sm"
          label={t.details(label)}
          icon={<Pencil size={14} strokeWidth={2} aria-hidden="true" />}
          onClick={onOpen}
        />
      </div>
      {hidden.length > 0 ? (
        <div role="cell" className="col-span-full mt-2">
          {hidden.map((name) => (
            <button
              key={name}
              type="button"
              data-error=""
              onClick={onOpen}
              className="block text-left text-13 leading-6 text-error underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {`${sizeFieldNames[name]}: ${error(name)}`}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Follows what is typed, with the same limits as the product list. */
function State({ size }: { size: FormSize }) {
  if (size.stock === "" || size.lowStockThreshold === "") return null;
  if (Number(size.stock) === 0) return <StatusPill status="cancelled" label={t.out} />;
  return Number(size.stock) <= Number(size.lowStockThreshold) ? <StatusPill status="pending" label={t.low} /> : null;
}
