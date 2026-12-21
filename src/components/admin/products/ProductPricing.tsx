"use client";

import { MoneyInput } from "@/components/ui";
import { en } from "@/i18n/en";
import { formatTaka } from "@/lib/format";
import { AdminCard } from "../AdminCard";
import { sizeErrorKey, typedNumber, type FormSize } from "./product-values";

const t = en.admin.products.form.pricing;
const FIELDS = [
  { name: "price", label: t.price },
  { name: "compareAtPrice", label: t.compareAt },
  { name: "costPrice", label: t.cost },
] as const;

type ProductPricingProps = {
  /** The default size; undefined while the product has no sizes. */
  size: FormSize | undefined;
  errors: Record<string, string>;
  onChange: (changes: Partial<FormSize>) => void;
};

/** Pricing (PDF 16): the three prices of the default size, and what they mean. */
export function ProductPricing({ size, errors, onChange }: ProductPricingProps) {
  return (
    <AdminCard
      title={t.title}
      action={
        size?.labelEn ? <span className="min-w-0 text-13 break-words text-muted">{t.size(size.labelEn)}</span> : null
      }
    >
      <div className="p-4 md:p-5">
        <div className="grid gap-x-4 gap-y-3 md:grid-cols-3">
          {FIELDS.map(({ name, label }) => (
            <MoneyInput
              key={name}
              label={label}
              disabled={!size}
              maxLength={10}
              value={size?.[name] ?? ""}
              onChange={(e) => onChange({ [name]: typedNumber(e.target.value) })}
              error={size ? errors[sizeErrorKey(size.key, name)] : undefined}
            />
          ))}
        </div>
        <p className="mt-3.5 min-h-5 text-13 leading-5 text-muted">{size ? <Result size={size} /> : t.noSizes}</p>
      </div>
    </AdminCard>
  );
}

/** "Customer sees 14% off · margin ৳52 (29%)", with the same rounding as in the shop. */
function Result({ size }: { size: FormSize }) {
  const [price, compareAt, cost] = [size.price, size.compareAtPrice, size.costPrice].map(Number);
  if (!(price > 0)) return null;
  const off = compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0;
  const profit = Math.round((price - cost) * 100) / 100;
  const margin =
    size.costPrice === "" || Number.isNaN(profit)
      ? null
      : t.margin(`${profit < 0 ? "−" : ""}${formatTaka(Math.abs(profit))}`, Math.round((profit / price) * 100));
  return (
    <>
      {t.customerSees} <strong className="font-bold">{off > 0 ? t.off(off) : formatTaka(price)}</strong>
      {margin ? ` · ${margin}` : null}
    </>
  );
}
