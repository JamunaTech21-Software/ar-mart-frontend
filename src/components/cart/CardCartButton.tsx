"use client";

import { useEffect, useRef } from "react";
import { ShoppingCart } from "lucide-react";
import { QuantityStepper } from "@/components/ui";
import { en } from "@/i18n/en";
import { setLineQuantity, useLine } from "@/lib/cart";
import { AddToCartButton, showCartError } from "./AddToCartButton";

type CardCartButtonProps = {
  variantId: number;
  productName: string;
  /** Name with the weight, for screen readers. */
  fullName: string;
};

/** "Add to cart" of a product card; − 2 + once the product is in the cart, where − at 1 removes it. */
export function CardCartButton({ variantId, productName, fullName }: CardCartButtonProps) {
  const { line, quantity } = useLine(variantId);
  const box = useRef<HTMLDivElement>(null);
  const hadFocus = useRef(false);
  const inCart = line !== undefined && quantity > 0;

  // The button that was pressed is replaced by the other control; without this, keyboard users lose their place.
  useEffect(() => {
    if (hadFocus.current && document.activeElement === document.body) {
      const buttons = box.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
      buttons?.[buttons.length - 1]?.focus({ preventScroll: true });
    }
  }, [inCart]);

  return (
    <div
      ref={box}
      className="flex min-w-0 flex-1"
      onFocus={() => {
        hadFocus.current = true;
      }}
      onBlur={(e) => {
        // Moving on to something else; a button that is taken away has no next target.
        if (e.relatedTarget) hadFocus.current = false;
      }}
    >
      {inCart ? (
        <QuantityStepper
          size="card"
          label={en.quantity.labelNamed(fullName)}
          value={quantity}
          min={0}
          max={line.maxQuantity}
          onChange={(next) => void setLineQuantity(line.id, next).catch(showCartError)}
        />
      ) : (
        <AddToCartButton
          variantId={variantId}
          productName={productName}
          size="card"
          className="min-w-0 flex-1"
          iconStart={<ShoppingCart size={16} strokeWidth={2} aria-hidden="true" />}
          aria-label={en.product.addToCartNamed(fullName)}
        />
      )}
    </div>
  );
}
