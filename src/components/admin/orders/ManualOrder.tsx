"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Check, X } from "lucide-react";
import { PlaceFields } from "@/components/account/PlaceFields";
import { Alert, Button, Checkbox, PhoneInput, QuantityStepper, Textarea, TextInput, type AlertTone } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { loadAdminCounts } from "@/lib/admin-counts";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, ClientErrorCode, isApiError } from "@/lib/api";
import type { AdminCustomerLookup, AdminManualOrderCreated, AdminManualQuote } from "@/lib/api/admin-types";
import type { Cart, CartLine } from "@/lib/api/cart-types";
import { normalizePhone } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { fieldErrors, focusFirstError } from "@/lib/forms";
import { formatTaka } from "@/lib/format";
import { showSuccess, showWarning } from "@/lib/notice";
import { usePlaces } from "@/lib/places";
import { AdminCard } from "../AdminCard";
import { ProductSearch, type PickedSize } from "./ProductSearch";

const t = en.admin.manual;
const a = en.account.addresses;

type Values = {
  phone: string;
  name: string;
  divisionId: string;
  districtId: string;
  thanaId: string;
  addressLine: string;
  note: string;
};
const EMPTY: Values = { phone: "", name: "", divisionId: "", districtId: "", thanaId: "", addressLine: "", note: "" };
type Errors = Partial<Record<keyof Values | "items" | "coupon", string>>;

type Line = PickedSize & { quantity: number };
type Lookup = { phone: string; data: AdminCustomerLookup | null; failed: boolean };
type Priced = { key: string; quote: AdminManualQuote | null; failed: string | null };
type Notice = { tone: AlertTone; text: string };

/**
 * Manual order (AM-120), opened from the button on PDF 13. The PDF does not draw it, so it uses the
 * layout of PDF 14: items on the left, customer and totals on the right. Next.js keeps a page alive
 * after leaving it, so a saved order starts a fresh form for the next one.
 */
export function ManualOrder() {
  const [visit, setVisit] = useState(0);
  const saved = useRef(false);
  useEffect(
    () => () => {
      if (!saved.current) return;
      saved.current = false;
      setVisit((n) => n + 1);
    },
    [],
  );
  return (
    <ManualOrderForm
      key={visit}
      onSaved={() => {
        saved.current = true;
      }}
    />
  );
}

function ManualOrderForm({ onSaved }: { onSaved: () => void }) {
  const router = useRouter();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [lines, setLines] = useState<Line[]>([]);
  /** Messages at a line: a size that no longer exists, or a quantity lowered to the stock. */
  const [lineNotes, setLineNotes] = useState<Record<number, string>>({});
  /** The price each size had in its first quote, so a change shows before saving. */
  const [firstPrice, setFirstPrice] = useState<Record<number, number>>({});
  const [couponText, setCouponText] = useState("");
  const [coupon, setCoupon] = useState<string | undefined>(undefined);
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [priced, setPriced] = useState<Priced | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [confirm, setConfirm] = useState(true);
  const [sms, setSms] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const places = usePlaces(values.divisionId, values.districtId);
  // Made once: sending the form again returns the same order.
  const checkoutId = useRef<string>(undefined);
  const noticeRef = useRef<HTMLDivElement>(null);

  const phone = normalizePhone(values.phone);
  const thanaId = Number(values.thanaId) || undefined;
  const items = lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity }));
  const key = JSON.stringify({ items, thanaId, couponCode: coupon, phone: phone ?? undefined, attempt });
  const current = priced?.key === key ? priced : null;
  // While a new quote is on the way, the last one stays on the screen.
  const quote = lines.length === 0 ? null : (current?.quote ?? priced?.quote ?? null);
  const pricing = lines.length > 0 && current === null;

  // Name and address of a known number.
  useEffect(() => {
    if (!phone) return;
    const mine = new AbortController();
    api
      .get<AdminCustomerLookup>("/admin/customers/lookup", { query: { phone }, signal: mine.signal })
      .then(({ data }) => {
        setLookup({ phone, data, failed: false });
        const place = data.address;
        // Only empty fields: what staff typed stays.
        setValues((v) => ({
          ...v,
          name: v.name.trim() ? v.name : (data.name ?? ""),
          ...(place && !v.divisionId && !v.addressLine.trim()
            ? {
                divisionId: String(place.division.id),
                districtId: String(place.district.id),
                thanaId: String(place.thana.id),
                addressLine: place.addressLine,
              }
            : {}),
        }));
      })
      .catch((err: unknown) => {
        if (mine.signal.aborted || (isApiError(err) && err.code === ClientErrorCode.ABORTED)) return;
        setLookup({ phone, data: null, failed: true });
      });
    return () => mine.abort();
  }, [phone]);

  // Prices, stock, delivery and coupon from the server, again after every change.
  useEffect(() => {
    const body = JSON.parse(key) as { items: unknown[] };
    if (body.items.length === 0) return;
    const mine = new AbortController();
    const timer = setTimeout(() => {
      api
        .post<AdminManualQuote>("/admin/orders/quote", body, { signal: mine.signal })
        .then(({ data }) => {
          setPriced({ key, quote: data, failed: null });
          takeCart(data.cart);
        })
        .catch((err: unknown) => {
          if (mine.signal.aborted || (isApiError(err) && err.code === ClientErrorCode.ABORTED)) return;
          const notes = linesOf(fieldErrors(err));
          if (Object.keys(notes).length > 0) setLineNotes((n) => ({ ...n, ...notes }));
          setPriced({ key, quote: null, failed: adminErrorMessage(err) });
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      mine.abort();
    };
    // takeCart and linesOf only set state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (notice) noticeRef.current?.scrollIntoView({ block: "nearest" });
  }, [notice]);

  /** What a quote says about the lines: lowered quantities and a coupon that does not work. */
  function takeCart(cart: Cart) {
    setFirstPrice((seen) => {
      const next = { ...seen };
      for (const item of cart.items) next[item.variant.id] ??= item.unitPrice;
      return next;
    });
    const reduced = cart.items.filter((item) => item.issue === "QUANTITY_REDUCED");
    if (reduced.length > 0) {
      setLines((ls) =>
        ls.map((l) => {
          const item = reduced.find((r) => r.variant.id === l.variantId);
          return item ? { ...l, quantity: item.quantity } : l;
        }),
      );
      setLineNotes((n) => ({ ...n, ...Object.fromEntries(reduced.map((r) => [r.variant.id, t.lineIssues.QUANTITY_REDUCED(r.quantity)])) }));
    }
    if (cart.couponRemoved) {
      setCoupon(undefined);
      setErrors((e) => ({ ...e, coupon: cart.couponRemoved?.reason }));
    }
  }

  /** "items.2.variantId" → the message at that line. */
  function linesOf(byField: Record<string, string>) {
    const notes: Record<number, string> = {};
    for (const [path, message] of Object.entries(byField)) {
      const index = /^items\.(\d+)\./.exec(path)?.[1];
      const line = index === undefined ? undefined : lines[Number(index)];
      if (line) notes[line.variantId] = message;
    }
    return notes;
  }

  function change(next: Partial<Values>) {
    setValues((v) => ({ ...v, ...next }));
    setErrors((e) => ({ ...e, ...Object.fromEntries(Object.keys(next).map((k) => [k, undefined])) }));
    setNotice(null);
  }

  function addSize(size: PickedSize) {
    setErrors((e) => ({ ...e, items: undefined }));
    setNotice(null);
    setLines((ls) =>
      ls.some((l) => l.variantId === size.variantId)
        ? ls.map((l) => (l.variantId === size.variantId ? { ...l, quantity: l.quantity + 1 } : l))
        : [...ls, { ...size, quantity: 1 }],
    );
  }

  function setQuantity(variantId: number, quantity: number) {
    setNotice(null);
    setLineNotes((n) => without(n, variantId));
    setLines((ls) => ls.map((l) => (l.variantId === variantId ? { ...l, quantity } : l)));
  }

  function remove(variantId: number) {
    setNotice(null);
    setLineNotes((n) => without(n, variantId));
    setLines((ls) => ls.filter((l) => l.variantId !== variantId));
  }

  function applyCoupon() {
    const code = couponText.trim().toUpperCase();
    setNotice(null);
    if (!code) return setErrors((e) => ({ ...e, coupon: t.errors.coupon }));
    setErrors((e) => ({ ...e, coupon: undefined }));
    setCoupon(code);
    setCouponText("");
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const blocked = quote?.cart.items.some((item) => item.issue === "OUT_OF_STOCK" || item.issue === "UNAVAILABLE");
    const found: Errors = {
      phone: phone ? undefined : en.auth.errors.phone,
      name: values.name.trim().length < 2 ? a.errors.recipientName : undefined,
      divisionId: values.divisionId ? undefined : a.errors.division,
      districtId: values.districtId ? undefined : a.errors.district,
      thanaId: values.thanaId ? undefined : a.errors.thana,
      addressLine: values.addressLine.trim().length < 5 ? a.errors.addressLine : undefined,
      items: lines.length === 0 ? t.errors.noItems : blocked || Object.keys(lineNotes).length > 0 ? t.errors.fixItems : undefined,
      coupon: errors.coupon,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return focusFirstError(form);
    if (!quote || pricing || current?.failed) return setNotice({ tone: "warning", text: t.errors.waitPrices });
    if (!quote.cart.summary.minimumOrder.met) return setNotice({ tone: "warning", text: minimumText(quote.cart) });

    setBusy(true);
    setNotice(null);
    checkoutId.current ??= crypto.randomUUID();
    try {
      const { data } = await api.post<AdminManualOrderCreated>("/admin/orders", {
        checkoutId: checkoutId.current,
        name: values.name.trim(),
        phone,
        address: {
          divisionId: Number(values.divisionId),
          districtId: Number(values.districtId),
          thanaId: Number(values.thanaId),
          addressLine: values.addressLine.trim(),
        },
        items,
        couponCode: coupon,
        note: values.note.trim() || undefined,
        expectedTotal: quote.cart.summary.total,
        confirm,
        sendSms: sms,
      });
      const orderNo = data.order.order.orderNo;
      if (data.sms === "FAILED") showWarning(`${t.saved(orderNo)}. ${t.smsFailed}`);
      else showSuccess(t.saved(orderNo));
      void loadAdminCounts();
      onSaved();
      router.push(routes.adminOrder(orderNo));
    } catch (err) {
      setBusy(false);
      const byField = fieldErrors(err);
      const notes = linesOf(byField);
      const fields: Errors = {};
      for (const [path, message] of Object.entries(byField)) {
        const name = path.replace(/^address\./, "");
        if (name in EMPTY) fields[name as keyof Values] = message;
        if (name === "couponCode") fields.coupon = message;
      }
      if (Object.keys(notes).length > 0) {
        setLineNotes((n) => ({ ...n, ...notes }));
        fields.items = t.errors.fixItems;
      }
      if (Object.keys(fields).length > 0) {
        setErrors((e) => ({ ...e, ...fields }));
        return focusFirstError(form);
      }
      // A price, stock or coupon change: the new prices come along and are shown before saving again.
      const cart = isApiError(err) ? (err.details as { cart?: Cart } | null | undefined)?.cart : undefined;
      if (cart) {
        setPriced({ key, quote: { zone: quote.zone, cart }, failed: null });
        takeCart(cart);
      } else if (isApiError(err) && err.status === 409) {
        setAttempt((n) => n + 1);
      }
      setNotice({ tone: "error", text: adminErrorMessage(err) });
    }
  }

  const lookingUp = phone !== null && lookup?.phone !== phone;
  const known = lookup?.phone === phone ? lookup : null;
  const phoneHint = lookingUp
    ? t.looking
    : known?.failed
      ? t.lookupFailed
      : known?.data
        ? known.data.orderCount > 0
          ? t.known(known.data.orderCount)
          : known.data.customerId !== null
            ? t.knownNoOrders
            : t.newCustomer
        : t.phoneHint;
  const units = lines.reduce((sum, l) => sum + l.quantity, 0);
  const wide = "md:col-span-2 xl:col-span-1";

  return (
    <>
      <div className="mb-5">
        <nav aria-label={en.common.breadcrumb} className="text-13 text-muted">
          <Link href={routes.adminOrders} className="hover:text-primary">
            {en.admin.orders.title}
          </Link>
          <span aria-hidden="true"> › </span>
          <span aria-current="page">{t.title}</span>
        </nav>
        <h1 className="font-sans text-24 font-bold text-ink">{t.title}</h1>
        <p className="mt-0.5 text-14 text-muted">{t.subtitle}</p>
      </div>

      <form
        onSubmit={submit}
        noValidate
        aria-busy={busy}
        className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px] xl:grid-rows-[auto_1fr]"
      >
        {/* Phone first: it comes first in the tab order, on the right on wide screens. */}
        <AdminCard title={t.customer} className="xl:col-start-2 xl:row-start-1">
          <div className="grid gap-4 px-4 pt-5 pb-5 md:grid-cols-2 md:px-5 xl:grid-cols-1">
            <PhoneInput
              label={en.auth.phone}
              required
              autoFocus
              placeholder={en.auth.phonePlaceholder}
              value={values.phone}
              onChange={(e) => change({ phone: e.target.value })}
              hint={phoneHint}
              error={errors.phone}
            />
            <TextInput
              label={a.recipientName}
              required
              autoComplete="off"
              maxLength={100}
              value={values.name}
              onChange={(e) => change({ name: e.target.value })}
              error={errors.name}
            />
            <PlaceFields places={places} values={values} onChange={change} errors={errors} />
            <Textarea
              label={a.addressLine}
              required
              rows={2}
              placeholder={a.addressLinePlaceholder}
              autoComplete="off"
              maxLength={255}
              value={values.addressLine}
              onChange={(e) => change({ addressLine: e.target.value })}
              error={errors.addressLine}
              className={wide}
            />
            <Textarea
              label={t.note}
              rows={2}
              placeholder={t.notePlaceholder}
              maxLength={500}
              value={values.note}
              onChange={(e) => change({ note: e.target.value })}
              error={errors.note}
              className={wide}
            />
            {places.failed ? <Retry text={a.errors.places} onRetry={places.retry} className={wide} /> : null}
          </div>
        </AdminCard>

        <AdminCard title={t.items(units)} className="xl:col-start-1 xl:row-span-2 xl:row-start-1">
          <div className="border-b border-border px-4 py-4 md:px-5">
            <ProductSearch onPick={addSize} error={errors.items} />
          </div>
          {lines.length === 0 ? (
            <p className="px-4 py-10 text-center text-15 text-muted md:px-5">{t.noItems}</p>
          ) : (
            <ul aria-label={t.items(units)}>
              {lines.map((line) => (
                <ItemLine
                  key={line.variantId}
                  line={line}
                  item={quote?.cart.items.find((item) => item.variant.id === line.variantId)}
                  firstPrice={firstPrice[line.variantId]}
                  note={lineNotes[line.variantId]}
                  onQuantity={(n) => setQuantity(line.variantId, n)}
                  onRemove={() => remove(line.variantId)}
                />
              ))}
            </ul>
          )}
        </AdminCard>

        <AdminCard title={t.summary} className="xl:col-start-2 xl:row-start-2">
          <div className="flex flex-col gap-4 px-4 pt-5 pb-5 md:px-5">
            <CouponField
              text={couponText}
              applied={coupon}
              error={errors.coupon}
              onText={(text) => {
                setCouponText(text);
                setErrors((e) => ({ ...e, coupon: undefined }));
              }}
              onApply={applyCoupon}
              onRemove={() => {
                setCoupon(undefined);
                setNotice(null);
              }}
            />
            <Totals quote={quote} thanaChosen={thanaId !== undefined} pricing={pricing} />
            {current?.failed ? <Retry text={current.failed} onRetry={() => setAttempt((n) => n + 1)} /> : null}
            <div className="flex flex-col gap-3 border-t border-border pt-4">
              <div>
                <Checkbox label={t.confirm} checked={confirm} onChange={(e) => setConfirm(e.target.checked)} />
                <p className="mt-1 pl-8 text-13 text-muted">{t.confirmHint}</p>
              </div>
              <Checkbox label={t.sms} checked={sms} onChange={(e) => setSms(e.target.checked)} />
            </div>
            {notice ? (
              <div ref={noticeRef} className="scroll-mt-20">
                <Alert tone={notice.tone}>{notice.text}</Alert>
              </div>
            ) : null}
            <Button
              type="submit"
              fullWidth
              aria-busy={busy}
              disabled={busy}
              iconStart={<Check size={16} strokeWidth={2.25} aria-hidden="true" />}
            >
              {busy ? t.saving : t.save}
            </Button>
          </div>
        </AdminCard>
      </form>
    </>
  );
}

function without(notes: Record<number, string>, variantId: number) {
  const next = { ...notes };
  delete next[variantId];
  return next;
}

const minimumText = (cart: Cart) =>
  t.minimum(formatTaka(cart.summary.minimumOrder.amount), formatTaka(cart.summary.minimumOrder.remaining));

type ItemLineProps = {
  line: Line;
  item: CartLine | undefined;
  firstPrice: number | undefined;
  note: string | undefined;
  onQuantity: (n: number) => void;
  onRemove: () => void;
};

/** One size in the order, priced by the server. */
function ItemLine({ line, item, firstPrice, note, onQuantity, onRemove }: ItemLineProps) {
  const unitPrice = item?.unitPrice ?? line.price;
  const problem = item?.issue === "OUT_OF_STOCK" || item?.issue === "UNAVAILABLE" ? t.lineIssues[item.issue] : (note ?? null);
  const name = `${line.nameEn} · ${line.labelEn}`;
  const max = item ? Math.max(line.quantity, item.maxQuantity) : 99;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b border-border px-4 py-3 last:border-b-0 md:grid-cols-[minmax(0,1fr)_84px_98px_84px_32px] md:px-5">
      <div className="col-span-full flex min-w-0 items-center gap-3 md:col-span-1">
        <span className="relative size-11 shrink-0 overflow-hidden rounded-md border border-border bg-sand">
          {line.imageUrl ? <Image src={line.imageUrl} alt="" fill sizes="44px" className="object-cover" /> : null}
        </span>
        <span className="min-w-0 break-words">
          <span className="block text-15 leading-5 font-semibold text-ink">{line.nameBn}</span>
          <span className="block text-13 leading-5 text-muted">
            {name} · {line.sku}
            {item?.isPreorder ? <span className="text-rust"> · {en.badge.preOrder}</span> : null}
          </span>
          {problem ? (
            <span role="alert" className="block text-13 leading-5 text-error">
              {problem}
            </span>
          ) : item?.stockLeft != null && item.stockLeft <= line.quantity + 2 ? (
            <span className="block text-13 leading-5 text-rust">{t.lowStock(item.stockLeft)}</span>
          ) : null}
          {firstPrice !== undefined && item && item.unitPrice !== firstPrice ? (
            <span role="status" className="block text-13 leading-5 font-semibold text-rust">
              {t.priceWas(formatTaka(firstPrice))}
            </span>
          ) : null}
        </span>
      </div>
      <div className="flex items-center gap-3 md:contents">
        <span className="font-display text-14 text-muted md:text-right md:text-15 md:font-semibold md:text-ink">{formatTaka(unitPrice)}</span>
        <QuantityStepper size="sm" value={line.quantity} max={max} onChange={onQuantity} label={t.quantityOf(name)} className="md:justify-self-end" />
      </div>
      <div className="flex items-center justify-end gap-2 md:contents">
        <span className="text-right font-display text-15 font-semibold text-ink">{formatTaka(item?.lineTotal ?? unitPrice * line.quantity)}</span>
        <button
          type="button"
          onClick={onRemove}
          aria-label={t.removeOf(name)}
          className="inline-flex size-8 items-center justify-center rounded-md text-muted hover:bg-sand hover:text-error focus-visible:outline-2 focus-visible:outline-primary md:justify-self-end"
        >
          <X size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

type CouponFieldProps = {
  text: string;
  applied: string | undefined;
  error: string | undefined;
  onText: (text: string) => void;
  onApply: () => void;
  onRemove: () => void;
};

function CouponField({ text, applied, error, onText, onApply, onRemove }: CouponFieldProps) {
  if (applied) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-md border border-green-100 bg-green-50 px-3.5 py-2.5">
        <span className="text-14 font-semibold text-green-800">{t.couponApplied(applied)}</span>
        <Button variant="text" size="sm" onClick={onRemove}>
          {t.removeCoupon}
        </Button>
      </div>
    );
  }
  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    // Enter applies the code; it does not send the order.
    if (e.key !== "Enter") return;
    e.preventDefault();
    onApply();
  }
  return (
    <div className="flex items-start gap-2.5">
      <TextInput
        label={t.coupon}
        compact
        autoComplete="off"
        placeholder={t.couponPlaceholder}
        maxLength={40}
        value={text}
        onChange={(e) => onText(e.target.value)}
        onKeyDown={onKeyDown}
        error={error}
        className="min-w-0 flex-1"
      />
      <Button variant="outline" size="sm" onClick={onApply} className="mt-[32px] shrink-0">
        {t.apply}
      </Button>
    </div>
  );
}

function Totals({ quote, thanaChosen, pricing }: { quote: AdminManualQuote | null; thanaChosen: boolean; pricing: boolean }) {
  const summary = quote?.cart.summary;
  const dash = "–";
  const noCharge = summary?.deliveryCharge == null;
  return (
    <div aria-busy={pricing} className="flex flex-col gap-2.5">
      <dl className="flex flex-col gap-2.5 text-15">
        <Line label={t.subtotal} value={summary ? formatTaka(summary.subtotal) : dash} />
        {summary && summary.discount > 0 && quote.cart.coupon ? (
          <Line label={t.discount(quote.cart.coupon.code)} value={`− ${formatTaka(summary.discount)}`} valueClass="text-rust" />
        ) : null}
        <Line
          label={quote?.zone ? t.delivery(quote.zone.nameEn) : t.deliveryUnknown}
          value={!noCharge && summary ? formatTaka(summary.deliveryCharge ?? 0) : thanaChosen ? dash : t.chooseThana}
          valueClass={noCharge && !thanaChosen ? "text-14 text-muted" : undefined}
        />
        <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-dashed border-border-strong pt-3.5">
          <dt className="text-18 font-bold text-ink">{t.total}</dt>
          <dd className="font-display text-22 font-bold text-primary">{summary ? formatTaka(summary.total) : dash}</dd>
        </div>
      </dl>
      <p className="text-13 text-muted">{pricing ? t.pricing : t.payment}</p>
      {quote && !quote.cart.summary.minimumOrder.met ? <p className="text-13 text-rust">{minimumText(quote.cart)}</p> : null}
    </div>
  );
}

function Line({ label, value, valueClass }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-ink">{label}</dt>
      <dd className={cn("text-right whitespace-nowrap text-ink", valueClass)}>{value}</dd>
    </div>
  );
}

function Retry({ text, onRetry, className }: { text: string; onRetry: () => void; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      <Alert tone="error" className="flex-1">
        {text}
      </Alert>
      <Button variant="outline" size="sm" onClick={onRetry}>
        {en.account.tryAgain}
      </Button>
    </div>
  );
}
