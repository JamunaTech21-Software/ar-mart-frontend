"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { routes, signInPath } from "@/config/store";
import { en } from "@/i18n/en";
import { isApiError, userMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { showError, showSuccess } from "@/lib/notice";
import { useSession } from "@/lib/session";
import { saveToWishlist, useWishlist } from "@/lib/wishlist";

type WishlistButtonProps = {
  productId: number;
  name: string;
  iconSize: number;
  /** Colour of the empty heart. */
  idleClass: string;
  className?: string;
};

/**
 * Heart that adds a product to the wishlist or takes it out (PDF 03, 27). Guests go to the login page and
 * come back. The PDF draws only the empty heart; a saved product has a filled green one.
 */
export function WishlistButton({ productId, name, iconSize, idleClass, className }: WishlistButtonProps) {
  const { status } = useSession();
  const saved = useWishlist().ids.has(productId);
  const [busy, setBusy] = useState(false);

  const signIn = () => window.location.assign(signInPath(window.location.pathname + window.location.search));

  async function toggle() {
    if (busy) return;
    if (status === "guest") return signIn();
    setBusy(true);
    try {
      await saveToWishlist(productId, !saved);
      if (saved) showSuccess(en.notices.wishlistRemoved(name));
      else showSuccess(en.notices.wishlistAdded(name), { label: en.notices.viewWishlist, href: routes.wishlist });
    } catch (err) {
      if (isApiError(err) && err.isUnauthorized) return signIn();
      showError(userMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={en.product.inWishlist(name)}
      className={cn(className, saved ? "text-primary" : idleClass)}
    >
      <Heart size={iconSize} strokeWidth={2} aria-hidden="true" className={cn(saved && "fill-current")} />
    </button>
  );
}
