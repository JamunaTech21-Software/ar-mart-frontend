"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Alert, Button, MoneyInput, TextInput, Toggle } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, isApiError } from "@/lib/api";
import type { AdminFlashSale } from "@/lib/api/admin-types";
import { fieldErrors, focusFirstError } from "@/lib/forms";
import { formatTaka } from "@/lib/format";
import { ProductSearch, type PickedSize } from "../orders/ProductSearch";
import { atMinute, dhakaMinute } from "./offer-format";

const t = en.admin.coupons.flash;
const f = en.admin.coupons.form;

type Item = { variantId: number; name: string; sku: string; price: number; salePrice: string; units: string; sold: number };
type Values = { titleEn: string; titleBn: string; startsAt: string; endsAt: string; isActive: boolean; items: Item[] };
type Errors = Partial<Record<"titleEn" | "startsAt" | "endsAt" | "items", string>>;
type ItemErrors = Record<number, { salePrice?: string; units?: string; other?: string }>;

function valuesOf(s: AdminFlashSale): Values {
  return {
    titleEn: s.titleEn ?? "",
    titleBn: s.titleBn ?? "",
    startsAt: dhakaMinute(s.startsAt),
    endsAt: dhakaMinute(s.endsAt),
    isActive: s.isActive,
    items: s.items.map((i) => ({
      variantId: i.variantId,
      name: `${i.nameEn} · ${i.labelEn}`,
      sku: i.sku,
      price: i.price,
      salePrice: String(i.salePrice),
      units: String(i.units),
      sold: i.sold,
    })),
  };
}

const EMPTY: Values = { titleEn: "", titleBn: "", startsAt: "", endsAt: "", isActive: true, items: [] };

type FlashSaleFormProps = { sale: AdminFlashSale | null; onSaved: (sale: AdminFlashSale, created: boolean) => void; onCancel: () => void };

/**
 * Flash sale form (AM-132). Not drawn in the PDF: UI kit fields, and a line per size with its sale price and
 * the units at that price. Saving sends the whole list.
 */
export function FlashSaleForm({ sale, onSaved, onCancel }: FlashSaleFormProps) {
  const [values, setValues] = useState<Values>(() => (sale ? valuesOf(sale) : EMPTY));
  const [errors, setErrors] = useState<Errors>({});
  const [itemErrors, setItemErrors] = useState<ItemErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function change(next: Partial<Values>, field?: keyof Errors) {
    setValues((v) => ({ ...v, ...next }));
    if (field) setErrors((e) => ({ ...e, [field]: undefined }));
    setFailure(null);
  }

  function changeItem(variantId: number, next: Partial<Item>, field: "salePrice" | "units") {
    setValues((v) => ({ ...v, items: v.items.map((i) => (i.variantId === variantId ? { ...i, ...next } : i)) }));
    setItemErrors((e) => ({ ...e, [variantId]: { ...e[variantId], [field]: undefined, other: undefined } }));
    setErrors((e) => ({ ...e, items: undefined }));
    setFailure(null);
  }

  function addSize(size: PickedSize) {
    setErrors((e) => ({ ...e, items: undefined }));
    setValues((v) =>
      v.items.some((i) => i.variantId === size.variantId)
        ? v
        : {
            ...v,
            items: [
              ...v.items,
              { variantId: size.variantId, name: `${size.nameEn} · ${size.labelEn}`, sku: size.sku, price: size.price, salePrice: "", units: "", sold: 0 },
            ],
          },
    );
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const found: Errors = {
      titleEn: values.titleEn.trim() ? undefined : t.errors.title,
      startsAt: values.startsAt ? undefined : t.errors.starts,
      endsAt: !values.endsAt ? t.errors.ends : values.startsAt && values.endsAt <= values.startsAt ? f.errors.endBeforeStart : undefined,
      items: values.items.length === 0 ? t.errors.noSizes : undefined,
    };
    const foundItems: ItemErrors = {};
    for (const i of values.items) {
      const price = /^\d+(\.\d{1,2})?$/.test(i.salePrice.trim()) ? Number(i.salePrice) : NaN;
      const units = /^\d+$/.test(i.units.trim()) ? Number(i.units) : NaN;
      const wrong = {
        salePrice: price > 0 && price < i.price ? undefined : t.errors.salePrice,
        units: !(units >= 1) ? t.errors.units : units < i.sold ? t.errors.belowSold(i.sold) : undefined,
      };
      if (wrong.salePrice || wrong.units) foundItems[i.variantId] = wrong;
    }
    if (Object.keys(foundItems).length > 0) found.items = t.errors.fixItems;
    setErrors(found);
    setItemErrors(foundItems);
    if (Object.values(found).some(Boolean)) return focusFirstError(form);

    const body = {
      titleEn: values.titleEn.trim(),
      titleBn: values.titleBn.trim() || null,
      startsAt: atMinute(values.startsAt),
      endsAt: atMinute(values.endsAt),
      isActive: values.isActive,
      items: values.items.map((i) => ({ variantId: i.variantId, salePrice: Number(i.salePrice), units: Number(i.units) })),
    };
    setBusy(true);
    setFailure(null);
    try {
      const { data } = sale ? await api.patch<AdminFlashSale>(`/admin/flash-sales/${sale.id}`, body) : await api.post<AdminFlashSale>("/admin/flash-sales", body);
      onSaved(data, !sale);
    } catch (err) {
      setBusy(false);
      const byField = fieldErrors(err);
      const top: Errors = {};
      const lines: ItemErrors = {};
      for (const [path, message] of Object.entries(byField)) {
        const m = /^items\.(\d+)\.(salePrice|units|variantId)$/.exec(path);
        const item = m ? values.items[Number(m[1])] : undefined;
        if (item && m) lines[item.variantId] = { ...lines[item.variantId], [m[2] === "variantId" ? "other" : m[2]]: message };
        else if (path === "items") top.items = message;
        else if (path === "titleEn" || path === "startsAt" || path === "endsAt") top[path] = message;
      }
      if (Object.keys(lines).length > 0) top.items ??= t.errors.fixItems;
      if (Object.keys(top).length > 0) {
        setErrors(top);
        setItemErrors(lines);
        return focusFirstError(form);
      }
      if (isApiError(err) && err.status === 409) {
        // Another sale at that time goes to the dates; sold units to the sizes.
        const message = err.message;
        if ((err.details as { flashSaleId?: number } | null | undefined)?.flashSaleId) setErrors({ startsAt: message });
        else setErrors({ items: message });
        return focusFirstError(form);
      }
      setFailure(adminErrorMessage(err));
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-4 px-4 pt-5 pb-5 md:px-5 xl:px-[23px]">
      <TextInput
        label={t.titleEn}
        required
        maxLength={120}
        autoComplete="off"
        placeholder={t.titlePlaceholder}
        value={values.titleEn}
        onChange={(e) => change({ titleEn: e.target.value }, "titleEn")}
        error={errors.titleEn}
      />
      <TextInput
        label={
          <>
            {t.titleBn} <span className="font-normal text-muted">({t.optional})</span>
          </>
        }
        maxLength={120}
        autoComplete="off"
        value={values.titleBn}
        onChange={(e) => change({ titleBn: e.target.value })}
      />
      <div className="grid gap-3 md:grid-cols-2 md:gap-4">
        <TextInput
          type="datetime-local"
          label={t.starts}
          required
          value={values.startsAt}
          onChange={(e) => change({ startsAt: e.target.value }, "startsAt")}
          error={errors.startsAt}
        />
        <TextInput
          type="datetime-local"
          label={t.ends}
          required
          min={values.startsAt || undefined}
          value={values.endsAt}
          onChange={(e) => change({ endsAt: e.target.value }, "endsAt")}
          error={errors.endsAt}
        />
      </div>

      <section aria-label={t.sizes(values.items.length)} className="flex flex-col gap-3">
        <h3 className="text-15 font-semibold text-ink">{t.sizes(values.items.length)}</h3>
        <ProductSearch onPick={addSize} error={errors.items} />
        {values.items.length === 0 ? <p className="text-14 text-muted">{t.noSizes}</p> : null}
        <ul className="flex flex-col gap-2.5">
          {values.items.map((i) => {
            const wrong = itemErrors[i.variantId];
            const cut = Number(i.salePrice) > 0 && Number(i.salePrice) < i.price ? Math.round((1 - Number(i.salePrice) / i.price) * 100) : null;
            return (
              <li key={i.variantId} className="rounded-md border border-border p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 break-words">
                    <p className="text-14 leading-5 font-semibold text-ink">{i.name}</p>
                    <p className="text-12 leading-5 text-muted">
                      {i.sku} · {t.normal(formatTaka(i.price))}
                      {cut !== null ? <span className="text-rust"> · {t.cut(cut)}</span> : null}
                      {i.sold > 0 ? <> · {t.sold(i.sold)}</> : null}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={f.removeProduct(i.name)}
                    onClick={() => {
                      setValues((v) => ({ ...v, items: v.items.filter((x) => x.variantId !== i.variantId) }));
                      setFailure(null);
                    }}
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-sand hover:text-error focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <X size={16} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2.5">
                  <MoneyInput
                    label={t.salePrice}
                    aria-label={t.salePriceOf(i.name)}
                    value={i.salePrice}
                    onChange={(e) => changeItem(i.variantId, { salePrice: e.target.value }, "salePrice")}
                    error={wrong?.salePrice}
                  />
                  <TextInput
                    label={t.units}
                    aria-label={t.unitsOf(i.name)}
                    inputMode="numeric"
                    autoComplete="off"
                    value={i.units}
                    onChange={(e) => changeItem(i.variantId, { units: e.target.value }, "units")}
                    error={wrong?.units}
                  />
                </div>
                {wrong?.other ? <p className="mt-1.5 text-13 text-error">{wrong.other}</p> : null}
              </li>
            );
          })}
        </ul>
      </section>

      {sale ? (
        <div>
          <Toggle checked={values.isActive} onCheckedChange={(isActive) => change({ isActive })} label={f.active} />
        </div>
      ) : null}
      {failure ? <Alert tone="error">{failure}</Alert> : null}
      <div className="flex flex-col gap-2.5">
        <Button type="submit" fullWidth aria-busy={busy} disabled={busy}>
          {busy ? f.saving : sale ? t.save : t.create}
        </Button>
        <Button variant="text" fullWidth onClick={onCancel} disabled={busy}>
          {f.cancel}
        </Button>
      </div>
    </form>
  );
}
