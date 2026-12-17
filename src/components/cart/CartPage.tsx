"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Lock, Trash2 } from "lucide-react";
import { Button, IconButton, QuantityStepper } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { CartLine, CartSummary } from "@/lib/api/cart-types";
import { clearCart, forgetNotices, refreshCart, useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/format";
import { CartSuggestions } from "./CartSuggestions";
import { CouponBox } from "./CouponBox";
import { FreeDeliveryBar } from "./FreeDeliveryBar";
import { CartAlerts, CartEmpty, CartPending, CheckoutButton, lineState, MinimumOrder, Totals, useCartChange } from "./shared";

const t = en.cart;
const card = "rounded-card border border-border bg-white";
/** Product, price, quantity, total, bin: the same for the head and the lines. */
const columns =
  "md:grid md:grid-cols-[minmax(0,1fr)_87px_170px_92px_40px] md:px-4 " +
  "lg:max-xl:grid-cols-[minmax(0,1fr)_68px_114px_76px_40px] xl:pr-[38px]";
const textButton =
  "relative rounded-xs before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

/** Cart page, step 1 of the order (PDF 04). One column below 1024px, with the summary under the products. */
export function CartPage() {
  const { cart, wanted } = useCart();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { error, run, changeLine } = useCartChange(titleRef);
  const [asking, setAsking] = useState(false);
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);
  const filled = cart !== null && cart.items.length > 0;

  useEffect(() => {
    clearTimeout(leaving.current);
    refreshCart();
    // A moment later, so that mounting twice (React in development) does not drop a message nobody has seen.
    return () => {
      leaving.current = setTimeout(forgetNotices);
    };
  }, []);

  function clearAll() {
    setAsking(false);
    titleRef.current?.focus();
    void run(clearCart);
  }

  return (
    <>
      <div className={cn("grid items-start gap-5 xl:gap-[25px]", filled && "lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_379px]")}>
        <section aria-labelledby="cart-title" className={cn(card, "min-w-0 overflow-hidden")}>
          <div className="flex min-h-[61px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 md:px-[22px]">
            <h1 ref={titleRef} id="cart-title" tabIndex={-1} className="text-18 font-bold text-ink outline-none">
              {filled ? t.pageTitle(cart.itemCount) : en.shell.myCart}
            </h1>
            {!filled ? null : asking ? (
              <p className="flex items-center gap-4 text-14">
                <span className="text-ink">{t.clearQuestion}</span>
                <button type="button" onClick={clearAll} className={cn(textButton, "font-semibold text-red")}>
                  {t.clearYes}
                </button>
                <button type="button" autoFocus onClick={() => setAsking(false)} className={cn(textButton, "font-semibold text-ink")}>
                  {t.clearNo}
                </button>
              </p>
            ) : (
              <button type="button" onClick={() => setAsking(true)} className={cn(textButton, "text-14 font-semibold text-red")}>
                {t.clearAll}
              </button>
            )}
          </div>
          <CartAlerts error={error} className="mx-4 mb-3 md:mx-[22px]" />

          {filled ? (
            <>
              <div
                aria-hidden="true"
                className={cn(columns, "hidden h-10 items-center border-b border-border bg-sand text-13 font-semibold text-muted")}
              >
                <span>{t.product}</span>
                <span>{en.product.price}</span>
                <span>{t.quantity}</span>
                <span>{t.total}</span>
              </div>
              <ul className="max-md:border-t max-md:border-border">
                {cart.items.map((line) => (
                  <PageLine key={line.id} line={line} wanted={wanted.get(line.id)} onChange={changeLine} />
                ))}
              </ul>
              <div className="flex min-h-[66px] items-center justify-between gap-4 px-4 md:px-[22px]">
                <Link href={routes.popular} className={cn(textButton, "inline-flex items-center gap-2.5 text-15 font-semibold text-primary")}>
                  <ChevronLeft size={16} strokeWidth={2.25} aria-hidden="true" />
                  {t.continueShopping}
                </Link>
                <button type="button" onClick={refreshCart} className={cn(textButton, "text-14 font-semibold text-ink md:mr-3.5")}>
                  {t.update}
                </button>
              </div>
            </>
          ) : (
            <div className="border-t border-border p-4 md:p-[22px]">{cart ? <CartEmpty /> : <CartPending />}</div>
          )}
        </section>

        {filled ? <OrderSummary summary={cart.summary} saving={wanted.size > 0} /> : null}
      </div>
      {cart ? <CartSuggestions inCart={cart.items.map((line) => line.product.id)} /> : null}
    </>
  );
}

function PageLine({
  line,
  wanted,
  onChange,
}: {
  line: CartLine;
  /** Quantity still being saved; 0 = being removed. */
  wanted: number | undefined;
  onChange: (line: CartLine, quantity: number) => void;
}) {
  const name = en.product.cardTitle(line.product.nameEn, line.variant.labelEn);
  const { blocked, note } = lineState(line);
  const removing = wanted === 0;
  const price = (
    <>
      <span className="sr-only">{en.product.price}</span>
      <span>{formatTaka(line.unitPrice)}</span>
      {line.compareAtPrice !== null && line.compareAtPrice > line.unitPrice ? (
        <>
          <span className="sr-only">{en.product.oldPrice}</span>
          <del className="text-13 text-subtle">{formatTaka(line.compareAtPrice)}</del>
        </>
      ) : null}
    </>
  );

  return (
    <li
      aria-busy={wanted !== undefined}
      className={cn(
        columns,
        "items-center gap-y-2.5 border-b border-border py-3",
        // Phones: photo and name with the bin, then quantity and total.
        "max-md:grid max-md:grid-cols-[90px_auto_minmax(0,1fr)_40px] max-md:px-4",
        removing && "opacity-50",
      )}
    >
      <div className="flex min-w-0 items-center gap-3.5 max-md:col-span-3 max-md:pr-3 md:pr-4">
        <div className="relative size-[76px] shrink-0 overflow-hidden rounded-md border border-border bg-sand">
          {line.product.imageUrl ? (
            <Image
              src={line.product.imageUrl}
              alt=""
              fill
              sizes="76px"
              className={cn("object-cover", blocked && "opacity-65 grayscale-75")}
            />
          ) : null}
        </div>
        <div className="min-w-0 wrap-break-word">
          <p className={cn("text-15 font-semibold md:text-16", blocked ? "text-muted" : "text-ink")}>
            {line.issue === "UNAVAILABLE" ? (
              line.product.nameEn
            ) : (
              <Link href={routes.product(line.product.slug)} className="hover:text-primary">
                {line.product.nameEn}
              </Link>
            )}
          </p>
          <p className="text-14 text-muted">{t.variantSku(line.variant.labelEn, line.variant.sku)}</p>
          {blocked ? null : <p className="flex items-baseline gap-2 text-15 text-ink md:hidden">{price}</p>}
          {note ? <p className={cn("text-13", blocked ? "text-error" : "text-rust")}>{note}</p> : null}
        </div>
      </div>
      <div className="flex flex-col text-15 text-ink max-md:hidden">{blocked ? null : price}</div>
      <div className="max-md:col-start-2 max-md:row-start-2">
        {blocked ? (
          <Button variant="outline" size="sm" disabled={removing} aria-label={t.remove(name)} onClick={() => onChange(line, 0)}>
            {t.removeShort}
          </Button>
        ) : (
          <QuantityStepper
            size="sm"
            value={wanted || line.quantity}
            max={line.maxQuantity}
            disabled={removing}
            onChange={(quantity) => onChange(line, quantity)}
          />
        )}
      </div>
      <p
        className={cn(
          "font-display text-15 font-bold text-green-800 transition-opacity max-md:col-span-2 max-md:row-start-2 max-md:justify-self-end",
          wanted !== undefined && "opacity-50",
        )}
      >
        {blocked ? null : (
          <>
            <span className="sr-only">{t.total}</span> {formatTaka(line.lineTotal)}
          </>
        )}
      </p>
      <IconButton
        label={t.remove(name)}
        disabled={removing}
        icon={<Trash2 size={16} strokeWidth={2} aria-hidden="true" />}
        onClick={() => onChange(line, 0)}
        className="max-md:col-start-4 max-md:row-start-1"
      />
    </li>
  );
}

/** Totals, coupon box and the checkout button. */
function OrderSummary({ summary, saving }: { summary: CartSummary; saving: boolean }) {
  return (
    <section aria-labelledby="summary-title" className={cn(card, "p-4 md:p-6")}>
      <h2 id="summary-title" className="mb-4 text-18 font-bold text-ink">
        {t.summary}
      </h2>
      <FreeDeliveryBar freeDelivery={summary.freeDelivery} />
      <Totals
        summary={summary}
        saving={saving}
        discountLabel={t.discount}
        deliveryLabel={t.delivery}
        deliveryLater={t.deliveryLater}
        totalLabel={t.total}
        className="mt-[22px]"
      />
      <div className="mt-5">
        <CouponBox />
      </div>
      <MinimumOrder summary={summary} className="mt-4 text-14 text-rust" />
      <div className="mt-4">
        <CheckoutButton
          summary={summary}
          saving={saving}
          size="lg"
          iconEnd={<ChevronRight size={16} strokeWidth={2.25} aria-hidden="true" />}
        />
      </div>
      <p className="mt-3 flex items-center justify-center gap-2 text-14 text-muted">
        <Lock size={14} strokeWidth={2} aria-hidden="true" className="shrink-0" />
        {t.secure}
      </p>
    </section>
  );
}
