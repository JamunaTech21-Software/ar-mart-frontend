"use client";

import { useState, type RefObject } from "react";
import { Alert, Button, ButtonLink, type ButtonProps } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { userMessage } from "@/lib/api";
import type { CartLine, CartSummary } from "@/lib/api/cart-types";
import { loadCart, setLineQuantity, useCart } from "@/lib/cart";
import { showSuccess } from "@/lib/notice";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/format";

/* Parts that the cart drawer (PDF 31), the cart page (PDF 04) and the checkout (PDF 05) have in common. */

const t = en.cart;

/** Runs changes of the cart and keeps the message of one that failed. */
export function useCartChange(titleRef: RefObject<HTMLElement | null>) {
  const [error, setError] = useState<string | null>(null);

  async function run(change: () => Promise<void>): Promise<boolean> {
    setError(null);
    try {
      await change();
      return true;
    } catch (err) {
      setError(userMessage(err));
      return false;
    }
  }

  function changeLine(line: CartLine, quantity: number) {
    // The bin disappears with its line, so the focus needs another place.
    if (quantity === 0) titleRef.current?.focus();
    return run(async () => {
      await setLineQuantity(line.id, quantity);
      if (quantity === 0) showSuccess(en.notices.cartRemoved(en.product.cardTitle(line.product.nameEn, line.variant.labelEn)));
    });
  }

  return { error, run, changeLine };
}

/** A line that cannot be ordered, and the short note under the name. */
export function lineState(line: CartLine): { blocked: boolean; note: string | null } {
  if (line.issue === "OUT_OF_STOCK") return { blocked: true, note: en.product.outOfStock };
  if (line.issue === "UNAVAILABLE") return { blocked: true, note: t.unavailable };
  if (line.isPreorder) return { blocked: false, note: en.badge.preOrder };
  return { blocked: false, note: line.stockLeft === null ? null : t.onlyLeft(line.stockLeft) };
}

/** A failed change, and quantities that the API had to lower (alerts of PDF 32). */
export function CartAlerts({ error, className }: { error: string | null; className: string }) {
  const { cart, reduced } = useCart();
  const lowered = cart?.items.filter((line) => reduced.has(line.id)) ?? [];
  return (
    <>
      {error ? (
        <Alert tone="error" className={className}>
          {error}
        </Alert>
      ) : null}
      {lowered.map((line) => (
        <Alert key={line.id} tone="warning" className={className}>
          {t.reduced(line.product.nameEn, line.quantity)}
        </Alert>
      ))}
    </>
  );
}

/** Instead of the lines while there is no cart yet. */
export function CartPending() {
  const { failed } = useCart();
  if (!failed) {
    return (
      <p role="status" className="text-15 text-muted">
        {en.home.loading}
      </p>
    );
  }
  return (
    <div className="flex flex-col items-start gap-3">
      <Alert tone="error" className="w-full">
        {t.loadFailed}
      </Alert>
      <Button variant="outline" onClick={() => void loadCart()}>
        {t.tryAgain}
      </Button>
    </div>
  );
}

export function CartEmpty({ onBrowse }: { onBrowse?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-10 text-center">
      <p className="text-15 text-muted">{t.empty}</p>
      <ButtonLink href={routes.popular} onClick={onBrowse}>
        {t.browse}
      </ButtonLink>
    </div>
  );
}

export function MinimumOrder({ summary, className }: { summary: CartSummary; className: string }) {
  if (summary.minimumOrder.met) return null;
  return <p className={className}>{t.minimumOrder(formatTaka(summary.minimumOrder.amount))}</p>;
}

type TotalsProps = {
  summary: CartSummary;
  saving: boolean;
  discountLabel: string;
  deliveryLabel: string;
  /** Instead of the charge while the address is not known. */
  deliveryLater: string;
  totalLabel: string;
  className: string;
};

/** Subtotal, discount, delivery and total of the order boxes (PDF 04, 05). */
export function Totals({ summary, saving, discountLabel, deliveryLabel, deliveryLater, totalLabel, className }: TotalsProps) {
  const row = "flex items-center justify-between gap-4";
  return (
    <dl aria-busy={saving} className={cn("flex flex-col gap-4 text-15 transition-opacity", saving && "opacity-50", className)}>
      <div className={row}>
        <dt>{t.subtotal}</dt>
        <dd>{formatTaka(summary.subtotal)}</dd>
      </div>
      <div className={row}>
        <dt>{discountLabel}</dt>
        <dd className="shrink-0 text-rust">− {formatTaka(summary.discount)}</dd>
      </div>
      <div className={row}>
        <dt>{deliveryLabel}</dt>
        <dd className={summary.deliveryCharge === null ? "text-right text-muted" : "shrink-0"}>
          {summary.deliveryCharge === null ? deliveryLater : formatTaka(summary.deliveryCharge)}
        </dd>
      </div>
      <div className={cn(row, "border-t border-dashed border-line pt-3.5 font-bold")}>
        <dt className="text-18">{totalLabel}</dt>
        <dd aria-live="polite" className="font-display text-20 text-green-800">
          {formatTaka(summary.total)}
        </dd>
      </div>
    </dl>
  );
}

type CheckoutButtonProps = Pick<ButtonProps, "size" | "iconEnd"> & {
  summary: CartSummary;
  saving: boolean;
  onLeave?: () => void;
};

/** While a change is saved the button only waits; it looks switched off when the order is not possible. */
export function CheckoutButton({ summary, saving, onLeave, ...button }: CheckoutButtonProps) {
  return summary.canCheckout && !saving ? (
    <ButtonLink {...button} href={routes.checkout} onClick={onLeave} fullWidth>
      {t.checkout}
    </ButtonLink>
  ) : (
    <Button {...button} fullWidth disabled={!summary.canCheckout} aria-disabled={saving}>
      {t.checkout}
    </Button>
  );
}
