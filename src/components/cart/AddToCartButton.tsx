"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, type ButtonProps } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { isApiError, userMessage } from "@/lib/api";
import { addToCart } from "@/lib/cart";
import { showAddedToCart, showError, showWarning } from "@/lib/notice";

type AddToCartButtonProps = Omit<ButtonProps, "onClick" | "children"> & {
  variantId: number;
  quantity?: number;
  /** Product name for the message afterwards. */
  productName: string;
  /** "Buy now": goes on to the checkout instead of staying on the page. */
  buyNow?: boolean;
};

/** Nothing left at all is an error; "only 2 more" is a warning (PDF 32). */
function someLeft(err: unknown) {
  const max = isApiError(err) && (err.details as { maxQuantity?: unknown } | null | undefined)?.maxQuantity;
  return typeof max === "number" && max > 0;
}

/** "Add to cart" and "Buy now" of the product cards and the product page (PDF 03, 27). */
export function AddToCartButton({ variantId, quantity = 1, productName, buyNow = false, ...button }: AddToCartButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function add() {
    if (busy) return;
    setBusy(true);
    try {
      await addToCart(variantId, quantity);
      if (buyNow) router.push(routes.checkout);
      else showAddedToCart(en.cart.added(productName));
    } catch (err) {
      (someLeft(err) ? showWarning : showError)(userMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button {...button} aria-busy={busy} onClick={add}>
      {buyNow ? en.product.buyNow : en.product.addToCart}
    </Button>
  );
}
