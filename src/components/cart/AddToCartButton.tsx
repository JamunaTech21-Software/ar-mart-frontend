"use client";

import { useState } from "react";
import { Button, type ButtonProps } from "@/components/ui";
import { en } from "@/i18n/en";
import { isApiError, userMessage } from "@/lib/api";
import { addToCart } from "@/lib/cart";
import { showAddedToCart, showError, showWarning } from "@/lib/notice";

type AddToCartButtonProps = Omit<ButtonProps, "onClick" | "children"> & {
  variantId: number;
  quantity?: number;
  /** Product name for the message afterwards. */
  productName: string;
};

/** Nothing left at all is an error; "only 2 more" is a warning (PDF 32). */
function someLeft(err: unknown) {
  const max = isApiError(err) && (err.details as { maxQuantity?: unknown } | null | undefined)?.maxQuantity;
  return typeof max === "number" && max > 0;
}

/** "Add to cart" of the product cards and the product page (PDF 03, 27). */
export function AddToCartButton({ variantId, quantity = 1, productName, ...button }: AddToCartButtonProps) {
  const [busy, setBusy] = useState(false);

  async function add() {
    if (busy) return;
    setBusy(true);
    try {
      await addToCart(variantId, quantity);
      showAddedToCart(en.cart.added(productName));
    } catch (err) {
      (someLeft(err) ? showWarning : showError)(userMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button {...button} aria-busy={busy} onClick={add}>
      {en.product.addToCart}
    </Button>
  );
}
