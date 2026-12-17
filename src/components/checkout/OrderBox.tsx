"use client";

import Image from "next/image";
import Link from "next/link";
import { Lock } from "lucide-react";
import { CouponBox } from "@/components/cart/CouponBox";
import { CartAlerts, lineState, MinimumOrder, Totals } from "@/components/cart/shared";
import { Alert, Button, Checkbox } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { Cart, CartLine } from "@/lib/api/cart-types";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/format";

const t = en.checkout;

type OrderBoxProps = {
  /** The button sends this form; the box stands beside it because the coupon has a form of its own. */
  formId: string;
  termsId: string;
  cart: Cart;
  zoneName: string | undefined;
  /** New totals are on their way. */
  pending: boolean;
  /** The order is being placed. */
  busy: boolean;
  terms: boolean;
  onTerms: (accepted: boolean) => void;
  termsError: string | undefined;
  error: string | undefined;
};

/** "Your order": products, coupon, totals, terms and the confirm button (PDF 05). */
export function OrderBox(props: OrderBoxProps) {
  const { formId, termsId, cart, zoneName, pending, busy, terms, onTerms, termsError, error } = props;
  const { summary } = cart;
  const blocked = cart.items.some((line) => lineState(line).blocked);

  return (
    <section aria-labelledby="order-title" className="min-w-0 rounded-card border border-border bg-white p-4 md:p-6">
      <h2 id="order-title" className="text-18 font-bold text-ink">
        {t.orderTitle}
      </h2>
      <CartAlerts error={null} className="mt-3" />
      <ul className="mt-2">
        {cart.items.map((line) => (
          <OrderLine key={line.id} line={line} />
        ))}
      </ul>
      <div className="mt-4">
        <CouponBox />
      </div>
      <Totals
        summary={summary}
        saving={pending}
        discountLabel={t.couponDiscount}
        deliveryLabel={zoneName ? t.deliveryTo(zoneName) : en.cart.delivery}
        deliveryLater={t.deliveryLater}
        totalLabel={t.grandTotal}
        className="mt-4"
      />
      <MinimumOrder summary={summary} className="mt-4 text-14 text-rust" />
      {blocked ? (
        <Alert tone="error" className="mt-4">
          {t.blocked}{" "}
          <Link href={routes.cart} className="font-semibold hover:underline">
            {t.openCart}
          </Link>
        </Alert>
      ) : null}
      <Checkbox
        id={termsId}
        checked={terms}
        onChange={(e) => onTerms(e.target.checked)}
        aria-invalid={termsError ? true : undefined}
        aria-describedby={termsError ? `${termsId}-error` : undefined}
        className="mt-5"
        label={
          <>
            {t.termsStart} <TermsLink href={routes.terms}>{t.terms}</TermsLink> {t.termsAnd}{" "}
            <TermsLink href={routes.returns}>{t.returnPolicy}</TermsLink>
          </>
        }
      />
      {termsError ? (
        <p id={`${termsId}-error`} role="alert" className="mt-1.5 text-13 text-error">
          {termsError}
        </p>
      ) : null}
      {error ? (
        <Alert tone="error" className="mt-4">
          {error}
        </Alert>
      ) : null}
      <Button
        type="submit"
        form={formId}
        size="lg"
        fullWidth
        disabled={!summary.canCheckout}
        aria-disabled={pending || busy}
        iconStart={<Lock size={16} strokeWidth={2} aria-hidden="true" />}
        className="mt-4"
      >
        {busy ? en.auth.busy : t.confirm}
      </Button>
      <p className="mt-3 text-center text-14 text-muted">{t.smsNote}</p>
    </section>
  );
}

function OrderLine({ line }: { line: CartLine }) {
  const { blocked, note } = lineState(line);
  return (
    <li className="flex items-center gap-3 border-b border-border py-3">
      <div className="relative size-16 shrink-0 overflow-hidden rounded-md border border-border bg-sand">
        {line.product.imageUrl ? (
          <Image
            src={line.product.imageUrl}
            alt=""
            fill
            sizes="64px"
            className={cn("object-cover", blocked && "opacity-65 grayscale-75")}
          />
        ) : null}
      </div>
      <div className="min-w-0 flex-1 wrap-break-word">
        <p className={cn("text-15 font-semibold", blocked ? "text-muted" : "text-ink")}>{line.product.nameEn}</p>
        <p className="text-14 text-muted">{t.variantTimes(line.variant.labelEn, line.quantity)}</p>
        {note ? <p className={cn("text-13", blocked ? "text-error" : "text-rust")}>{note}</p> : null}
      </div>
      {blocked ? null : <p className="font-display text-15 font-semibold text-ink">{formatTaka(line.lineTotal)}</p>}
    </li>
  );
}

/** Opens beside the checkout, so nothing typed is lost. */
function TermsLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="font-semibold text-primary hover:underline">
      {children}
    </a>
  );
}
