"use client";

import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from "react";
import { Search, X } from "lucide-react";
import { Alert, Button, Checkbox, MoneyInput, PercentInput, SegmentedControl, Select, TextInput, Toggle } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, ClientErrorCode, isApiError } from "@/lib/api";
import type { AdminCategory, AdminCoupon, AdminCouponScope, AdminCouponType, AdminProductRow } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { fieldErrors, focusFirstError } from "@/lib/forms";
import { dhakaDay, endOfDay, startOfDay } from "./offer-format";

const t = en.admin.coupons.form;
const TYPES: AdminCouponType[] = ["PERCENT", "FIXED", "FREE_DELIVERY"];
const SCOPES: AdminCouponScope[] = ["ALL", "CATEGORIES", "PRODUCTS"];

type Named = { id: number; nameEn: string };
type Values = {
  code: string;
  type: AdminCouponType;
  amount: string;
  minOrder: string;
  startsOn: string;
  endsOn: string;
  usageLimit: string;
  scope: AdminCouponScope;
  categories: Named[];
  products: Named[];
  isActive: boolean;
};
type Name = "code" | "amount" | "minOrder" | "startsAt" | "endsAt" | "usageLimit" | "categoryIds" | "productIds";
type Errors = Partial<Record<Name, string>>;

const EMPTY: Values = {
  code: "",
  type: "PERCENT",
  amount: "",
  minOrder: "",
  startsOn: "",
  endsOn: "",
  usageLimit: "",
  scope: "ALL",
  categories: [],
  products: [],
  isActive: true,
};

function valuesOf(c: AdminCoupon): Values {
  return {
    code: c.code,
    type: c.type,
    amount: c.type === "FREE_DELIVERY" ? "" : String(c.amount),
    minOrder: c.minOrder ? String(c.minOrder) : "",
    startsOn: c.startsAt ? dhakaDay(c.startsAt) : "",
    endsOn: c.endsAt ? dhakaDay(c.endsAt) : "",
    usageLimit: c.usageLimit === null ? "" : String(c.usageLimit),
    scope: c.scope,
    categories: c.categories,
    products: c.products,
    isActive: c.isActive,
  };
}

const money = (v: string) => (/^\d+(\.\d{1,2})?$/.test(v.trim()) ? Number(v) : null);

/** Checks in the browser, then the body the API reads. */
function check(v: Values): { errors: Errors; body: Record<string, unknown> } {
  const errors: Errors = {};
  const code = v.code.trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]{2,39}$/.test(code)) errors.code = t.errors.code;
  const amount = v.type === "FREE_DELIVERY" ? 0 : money(v.amount);
  if (v.type === "PERCENT" && (amount === null || !Number.isInteger(amount) || amount < 1 || amount > 90)) errors.amount = t.errors.percent;
  if (v.type === "FIXED" && (amount === null || amount <= 0)) errors.amount = t.errors.amount;
  const minOrder = v.minOrder.trim() ? money(v.minOrder) : 0;
  if (minOrder === null) errors.minOrder = t.errors.money;
  if (v.startsOn && v.endsOn && v.endsOn < v.startsOn) errors.endsAt = t.errors.endBeforeStart;
  const usageLimit = v.usageLimit.trim() ? Number(v.usageLimit) : null;
  if (usageLimit !== null && (!Number.isInteger(usageLimit) || usageLimit < 1)) errors.usageLimit = t.errors.limit;
  if (v.scope === "CATEGORIES" && v.categories.length === 0) errors.categoryIds = t.errors.categories;
  if (v.scope === "PRODUCTS" && v.products.length === 0) errors.productIds = t.errors.products;
  return {
    errors,
    body: {
      code,
      type: v.type,
      amount: amount ?? 0,
      minOrder: minOrder ?? 0,
      startsAt: v.startsOn ? startOfDay(v.startsOn) : null,
      endsAt: v.endsOn ? endOfDay(v.endsOn) : null,
      usageLimit,
      scope: v.scope,
      categoryIds: v.scope === "CATEGORIES" ? v.categories.map((c) => c.id) : [],
      productIds: v.scope === "PRODUCTS" ? v.products.map((p) => p.id) : [],
      isActive: v.isActive,
    },
  };
}

/** All categories for "Applies to", loaded once. Sub-categories come after their parent. */
let categoryList: Promise<(Named & { depth: number })[]> | null = null;
function loadCategories() {
  const flat = (list: AdminCategory[], depth: number): (Named & { depth: number })[] =>
    list.flatMap((c) => [{ id: c.id, nameEn: c.nameEn, depth }, ...flat(c.children, depth + 1)]);
  categoryList ??= api.get<AdminCategory[]>("/admin/categories").then(
    ({ data }) => flat(data, 0),
    (err: unknown) => {
      categoryList = null;
      throw err;
    },
  );
  return categoryList;
}

type CouponFormProps = {
  /** null: a new coupon. */
  coupon: AdminCoupon | null;
  onSaved: (coupon: AdminCoupon, created: boolean) => void;
  onCancel?: () => void;
};

/** "New coupon" (PDF 19); Edit opens the same form filled in. */
export function CouponForm({ coupon, onSaved, onCancel }: CouponFormProps) {
  const [values, setValues] = useState<Values>(() => (coupon ? valuesOf(coupon) : EMPTY));
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const locked = coupon?.locked ?? false;

  function change(next: Partial<Values>, field?: Name) {
    setValues((v) => ({ ...v, ...next }));
    if (field) setErrors((e) => ({ ...e, [field]: undefined }));
    setFailure(null);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const { errors: found, body } = check(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return focusFirstError(form);
    // Only what changes: dates and links that were not touched stay as they are.
    let send = body;
    if (coupon) {
      const before = check(valuesOf(coupon)).body;
      send = Object.fromEntries(Object.entries(body).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(before[k])));
      if (Object.keys(send).length === 0) return onSaved(coupon, false);
    }
    setBusy(true);
    setFailure(null);
    try {
      const { data } = coupon ? await api.patch<AdminCoupon>(`/admin/coupons/${coupon.id}`, send) : await api.post<AdminCoupon>("/admin/coupons", send);
      onSaved(data, !coupon);
    } catch (err) {
      setBusy(false);
      const byField = fieldErrors(err) as Errors;
      if (Object.keys(byField).length > 0) {
        setErrors(byField);
        return focusFirstError(form);
      }
      // A code that is taken, or a used coupon whose code or type changed.
      if (isApiError(err) && err.status === 409 && /code/i.test(err.message)) {
        setErrors({ code: err.message });
        return focusFirstError(form);
      }
      setFailure(adminErrorMessage(err));
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-4 px-4 pt-5 pb-5 md:px-5 xl:px-[23px]">
      <TextInput
        label={t.code}
        required
        autoComplete="off"
        maxLength={40}
        placeholder={t.codePlaceholder}
        value={values.code}
        disabled={locked}
        onChange={(e) => change({ code: e.target.value.toUpperCase() }, "code")}
        hint={locked ? t.locked : undefined}
        error={errors.code}
        className="[&_input]:tracking-[0.04em] [&_input]:uppercase"
      />
      <div>
        <p aria-hidden="true" className="mb-2 text-15 font-semibold text-ink">
          {t.type}
        </p>
        <SegmentedControl
          label={t.type}
          value={values.type}
          onValueChange={(type) => !locked && change({ type: type as AdminCouponType, amount: "" }, "amount")}
          segments={TYPES.map((id) => ({ id, label: t.types[id] }))}
          className="w-full [&>button]:flex-1 [&>button]:px-1"
        />
      </div>
      <div className="grid grid-cols-2 gap-3 md:gap-4">
        {values.type === "PERCENT" ? (
          <PercentInput label={t.amount} required value={values.amount} onChange={(e) => change({ amount: e.target.value }, "amount")} error={errors.amount} />
        ) : values.type === "FIXED" ? (
          <MoneyInput label={t.amount} required value={values.amount} onChange={(e) => change({ amount: e.target.value }, "amount")} error={errors.amount} />
        ) : (
          <MoneyInput label={t.amount} value="" disabled placeholder="—" />
        )}
        <MoneyInput label={t.minOrder} placeholder="0" value={values.minOrder} onChange={(e) => change({ minOrder: e.target.value }, "minOrder")} error={errors.minOrder} />
        <TextInput type="date" label={t.starts} value={values.startsOn} onChange={(e) => change({ startsOn: e.target.value }, "startsAt")} error={errors.startsAt} />
        <TextInput
          type="date"
          label={t.ends}
          min={values.startsOn || undefined}
          value={values.endsOn}
          onChange={(e) => change({ endsOn: e.target.value }, "endsAt")}
          error={errors.endsAt}
        />
        <p className="col-span-full -mt-1.5 text-13 text-muted">{t.datesHint}</p>
      </div>
      <TextInput
        label={t.usageLimit}
        inputMode="numeric"
        autoComplete="off"
        placeholder={t.usageLimitPlaceholder}
        value={values.usageLimit}
        onChange={(e) => change({ usageLimit: e.target.value }, "usageLimit")}
        hint={t.usageHint}
        error={errors.usageLimit}
      />
      <Select label={t.appliesTo} value={values.scope} onChange={(e) => change({ scope: e.target.value as AdminCouponScope }, values.scope === "PRODUCTS" ? "productIds" : "categoryIds")}>
        {SCOPES.map((s) => (
          <option key={s} value={s}>
            {t.scopes[s]}
          </option>
        ))}
      </Select>
      {values.scope === "CATEGORIES" ? (
        <CategoryChoice chosen={values.categories} onChange={(categories) => change({ categories }, "categoryIds")} error={errors.categoryIds} />
      ) : null}
      {values.scope === "PRODUCTS" ? (
        <ProductChoice chosen={values.products} onChange={(products) => change({ products }, "productIds")} error={errors.productIds} />
      ) : null}
      {coupon ? (
        <div>
          <Toggle checked={values.isActive} onCheckedChange={(isActive) => change({ isActive })} label={t.active} />
          <p className="mt-1 text-13 text-muted">{t.activeHint}</p>
        </div>
      ) : null}
      {failure ? <Alert tone="error">{failure}</Alert> : null}
      <div className="flex flex-col gap-2.5">
        <Button type="submit" fullWidth aria-busy={busy} disabled={busy}>
          {busy ? t.saving : coupon ? t.save : t.create}
        </Button>
        {onCancel ? (
          <Button variant="text" fullWidth onClick={onCancel} disabled={busy}>
            {t.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

type ChoiceProps = { chosen: Named[]; onChange: (next: Named[]) => void; error?: string };

function CategoryChoice({ chosen, onChange, error }: ChoiceProps) {
  const [list, setList] = useState<(Named & { depth: number })[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    loadCategories().then(
      (l) => current && setList(l),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [attempt]);
  const ids = new Set(chosen.map((c) => c.id));
  return (
    <fieldset>
      <legend className="mb-2 text-15 font-semibold text-ink">{t.categories}</legend>
      {failed ? (
        <div className="flex flex-wrap items-center gap-3">
          <Alert tone="error" className="flex-1">
            {t.categoriesFailed}
          </Alert>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            {en.account.tryAgain}
          </Button>
        </div>
      ) : !list ? (
        <p className="text-14 text-muted">{t.loading}</p>
      ) : (
        <div
          data-error={error ? "" : undefined}
          tabIndex={error ? -1 : undefined}
          className={cn("flex max-h-[220px] flex-col gap-2 overflow-y-auto rounded-md border p-3", error ? "border-error" : "border-border-strong")}
        >
          {list.map((c) => (
            <Checkbox
              key={c.id}
              label={c.nameEn}
              checked={ids.has(c.id)}
              onChange={(e) => onChange(e.target.checked ? [...chosen, c] : chosen.filter((x) => x.id !== c.id))}
              className={cn("text-14", c.depth > 0 && "pl-6")}
            />
          ))}
        </div>
      )}
      <p className={cn("mt-1.5 text-13", error ? "text-error" : "text-muted")}>{error ?? t.categoriesHint}</p>
    </fieldset>
  );
}

/** Search the products and tick them as chips. ↑ ↓ and Enter work here too. */
function ProductChoice({ chosen, onChange, error }: ChoiceProps) {
  const listId = useId();
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ q: string; rows: AdminProductRow[] } | null>(null);
  const [active, setActive] = useState(0);
  const query = q.trim();

  useEffect(() => {
    if (query.length < 2) return;
    const mine = new AbortController();
    const timer = setTimeout(() => {
      api
        .get<AdminProductRow[]>("/admin/products", { query: { q: query, limit: 8 }, signal: mine.signal })
        .then(({ data }) => {
          setFound({ q: query, rows: data });
          setActive(0);
        })
        .catch((err: unknown) => {
          if (mine.signal.aborted || (isApiError(err) && err.code === ClientErrorCode.ABORTED)) return;
          setFound({ q: query, rows: [] });
        });
    }, 200);
    return () => {
      clearTimeout(timer);
      mine.abort();
    };
  }, [query]);

  const ids = new Set(chosen.map((p) => p.id));
  const rows = found?.q === query ? found.rows.filter((p) => !ids.has(p.id)) : [];
  const open = query.length >= 2 && found?.q === query;

  function pick(p: AdminProductRow) {
    onChange([...chosen, { id: p.id, nameEn: p.nameEn }]);
    setQ("");
    setFound(null);
  }
  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      if (rows[active]) pick(rows[active]);
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && rows.length > 0) {
      e.preventDefault();
      setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length);
    }
  }

  return (
    <div>
      <TextInput
        label={t.products}
        compact
        icon={<Search size={16} strokeWidth={2} aria-hidden="true" />}
        placeholder={t.productSearch}
        autoComplete="off"
        role="combobox"
        aria-expanded={open && rows.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && rows[active] ? `${listId}-${active}` : undefined}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={onKeyDown}
        error={error}
      />
      {open ? (
        <div id={listId} role="listbox" aria-label={t.products} className="mt-2 max-h-[220px] overflow-y-auto rounded-md border border-border">
          {rows.length === 0 ? <p className="px-3.5 py-3 text-14 text-muted">{t.noProducts}</p> : null}
          {rows.map((p, i) => (
            <div
              key={p.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(p)}
              className={cn("cursor-pointer border-b border-border px-3.5 py-2 text-14 text-ink last:border-b-0", i === active ? "bg-green-50" : "bg-white")}
            >
              {p.nameEn}
            </div>
          ))}
        </div>
      ) : null}
      {chosen.length > 0 ? (
        <ul className="mt-2.5 flex flex-wrap gap-2">
          {chosen.map((p) => (
            <li key={p.id} className="inline-flex items-center gap-1 rounded-pill bg-green-50 py-1 pr-1 pl-3 text-13 font-medium text-green-800">
              {p.nameEn}
              <button
                type="button"
                aria-label={t.removeProduct(p.nameEn)}
                onClick={() => onChange(chosen.filter((x) => x.id !== p.id))}
                className="inline-flex size-6 items-center justify-center rounded-pill hover:bg-green-100 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <X size={13} strokeWidth={2.25} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
