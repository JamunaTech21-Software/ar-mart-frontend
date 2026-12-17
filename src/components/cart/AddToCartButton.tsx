"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { isApiError, userMessage } from "@/lib/api";
import { addToCart, quantityInCart, useLine } from "@/lib/cart";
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
export function showCartError(err: unknown) {
  const max = isApiError(err) && (err.details as { maxQuantity?: unknown } | null | undefined)?.maxQuantity;
  (typeof max === "number" && max > 0 ? showWarning : showError)(userMessage(err));
}

/**
 * "Add to cart" and "Buy now" of the product cards and the product page (PDF 03, 27).
 * On the product page, a product that is in the cart shows "Added (2)" and another click adds more;
 * product cards show − 2 + instead (CardCartButton).
 */
export function AddToCartButton({ variantId, quantity = 1, productName, buyNow = false, ...button }: AddToCartButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const { quantity: quantityNow } = useLine(variantId);
  const inCart = buyNow ? 0 : quantityNow;

  async function add() {
    if (busy) return;
    setBusy(true);
    const before = quantityInCart(variantId);
    try {
      await addToCart(variantId, quantity);
      if (buyNow) router.push(routes.checkout);
      else showAddedToCart(
        before > 0 ? en.cart.addedMore(productName, quantityInCart(variantId)) : en.cart.added(productName),
      );
    } catch (err) {
      showCartError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      {...button}
      {...(inCart > 0
        ? {
            iconStart: <Check size={button.size === "lg" ? 18 : 16} strokeWidth={2.25} aria-hidden="true" />,
            "aria-label": en.product.inCartNamed(productName, inCart),
          }
        : {})}
      aria-busy={busy}
      onClick={add}
    >
      {buyNow ? en.product.buyNow : inCart > 0 ? en.product.inCart(inCart) : en.product.addToCart}
    </Button>
  );
}
