"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Trash2, X } from "lucide-react";
import { Alert, Button, ButtonLink, IconButton, QuantityStepper } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { userMessage } from "@/lib/api";
import type { Cart, CartLine } from "@/lib/api/cart-types";
import { closeCart, loadCart, setLineQuantity, useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/format";
import { FreeDeliveryBar } from "./FreeDeliveryBar";

const t = en.cart;

/** Cart panel that slides in from the right (PDF 31). A native modal dialog: focus stays inside, Escape closes it. */
export function CartDrawer() {
  const { drawerOpen } = useCart();
  const pathname = usePathname();

  // "Back" while the panel is open.
  useEffect(() => closeCart, [pathname]);

  return drawerOpen ? <Drawer /> : null;
}

function Drawer() {
  const { cart, failed, wanted, reduced } = useCart();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  async function change(line: CartLine, quantity: number) {
    setError(null);
    // The bin disappears with its line, so the focus needs another place.
    if (quantity === 0) titleRef.current?.focus();
    try {
      await setLineQuantity(line.id, quantity);
    } catch (err) {
      setError(userMessage(err));
    }
  }

  const lowered = cart?.items.filter((line) => reduced.has(line.id)) ?? [];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cart-drawer-title"
      onClose={closeCart}
      // A click on the dialog element itself is a click on the backdrop.
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-[400px] translate-x-full overflow-hidden rounded-l-card bg-white text-ink shadow-drawer transition-transform duration-200 backdrop:bg-overlay open:translate-x-0 motion-reduce:transition-none starting:open:translate-x-full"
    >
      <div className="flex h-full flex-col">
        <div className="flex h-[77px] shrink-0 items-center justify-between border-b border-border px-5">
          <h2 ref={titleRef} id="cart-drawer-title" tabIndex={-1} className="text-18 font-bold outline-none">
            {cart ? t.title(cart.itemCount) : en.shell.myCart}
          </h2>
          <IconButton
            label={t.close}
            icon={<X size={18} strokeWidth={2} aria-hidden="true" />}
            onClick={() => dialogRef.current?.close()}
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-[18px] pb-5">
          {error ? (
            <Alert tone="error" className="mb-3">
              {error}
            </Alert>
          ) : null}
          {lowered.map((line) => (
            <Alert key={line.id} tone="warning" className="mb-3">
              {t.reduced(line.product.nameEn, line.quantity)}
            </Alert>
          ))}
          {!cart ? (
            failed ? (
              <div className="flex flex-col items-start gap-3">
                <Alert tone="error" className="w-full">
                  {t.loadFailed}
                </Alert>
                <Button variant="outline" onClick={() => void loadCart()}>
                  {t.tryAgain}
                </Button>
              </div>
            ) : (
              <p role="status" className="text-15 text-muted">
                {en.home.loading}
              </p>
            )
          ) : cart.items.length === 0 ? (
            <div className="flex flex-col items-center gap-4 py-10 text-center">
              <p className="text-15 text-muted">{t.empty}</p>
              <ButtonLink href={routes.popular} onClick={closeCart}>
                {t.browse}
              </ButtonLink>
            </div>
          ) : (
            <>
              <FreeDeliveryBar freeDelivery={cart.summary.freeDelivery} />
              <ul className="mt-2">
                {cart.items.map((line) => (
                  <DrawerLine key={line.id} line={line} wanted={wanted.get(line.id)} onChange={change} />
                ))}
              </ul>
            </>
          )}
        </div>

        {cart && cart.items.length > 0 ? <DrawerFooter summary={cart.summary} saving={wanted.size > 0} /> : null}
      </div>
    </dialog>
  );
}

function DrawerLine({
  line,
  wanted,
  onChange,
}: {
  line: CartLine;
  /** Quantity still being saved. */
  wanted: number | undefined;
  onChange: (line: CartLine, quantity: number) => void;
}) {
  const name = en.product.cardTitle(line.product.nameEn, line.variant.labelEn);
  const blocked = line.issue === "OUT_OF_STOCK" || line.issue === "UNAVAILABLE";
  const removing = wanted === 0;
  const note =
    line.issue === "OUT_OF_STOCK"
      ? en.product.outOfStock
      : line.issue === "UNAVAILABLE"
        ? t.unavailable
        : line.isPreorder
          ? en.badge.preOrder
          : line.stockLeft !== null
            ? t.onlyLeft(line.stockLeft)
            : null;

  return (
    <li
      aria-busy={wanted !== undefined}
      className={cn("flex items-center gap-3 border-b border-border py-3", removing && "opacity-50")}
    >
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
      <div className="min-w-0 flex-1">
        <p className="text-15 leading-[22px] font-semibold wrap-break-word">
          {line.issue === "UNAVAILABLE" ? (
            <span className="text-muted">{name}</span>
          ) : (
            <Link
              href={routes.product(line.product.slug)}
              onClick={closeCart}
              className={cn("hover:text-primary", blocked && "text-muted")}
            >
              {name}
            </Link>
          )}
        </p>
        {blocked ? null : (
          <div className="mt-1.5 flex items-center gap-3">
            <QuantityStepper
              size="sm"
              value={wanted || line.quantity}
              max={line.maxQuantity}
              disabled={removing}
              onChange={(quantity) => onChange(line, quantity)}
            />
            <span className="text-14 text-muted">× {formatTaka(line.unitPrice)}</span>
          </div>
        )}
        {note ? <p className={cn("mt-1 text-13", blocked ? "text-error" : "text-rust")}>{note}</p> : null}
      </div>
      <IconButton
        size="sm"
        label={t.remove(name)}
        disabled={removing}
        icon={<Trash2 size={15} strokeWidth={2} aria-hidden="true" />}
        onClick={() => onChange(line, 0)}
      />
    </li>
  );
}

function DrawerFooter({ summary, saving }: { summary: Cart["summary"]; saving: boolean }) {
  return (
    <div className="shrink-0 border-t border-border bg-cream px-5 pt-3.5 pb-[calc(16px+env(safe-area-inset-bottom))]">
      <p className="flex items-center justify-between">
        <span className="text-15">{t.subtotal}</span>
        <span
          aria-live="polite"
          aria-busy={saving}
          className={cn("font-display text-20 font-bold text-green-800 transition-opacity", saving && "opacity-50")}
        >
          {formatTaka(summary.subtotal)}
        </span>
      </p>
      {summary.minimumOrder.met ? null : (
        <p className="mt-1 text-14 text-rust">{t.minimumOrder(formatTaka(summary.minimumOrder.amount))}</p>
      )}
      <div className="mt-2 flex flex-col gap-2.5">
        {summary.canCheckout && !saving ? (
          <ButtonLink href={routes.checkout} onClick={closeCart} fullWidth>
            {t.checkout}
          </ButtonLink>
        ) : (
          // While a change is saved the button only waits; it looks switched off when the order is not possible.
          <Button fullWidth disabled={!summary.canCheckout} aria-disabled={saving}>
            {t.checkout}
          </Button>
        )}
        <ButtonLink href={routes.cart} onClick={closeCart} variant="outline" fullWidth>
          {t.viewCart}
        </ButtonLink>
      </div>
    </div>
  );
}
