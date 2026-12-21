"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { ShoppingCart } from "lucide-react";
import { HeaderCircle, withCount } from "@/components/layout/HeaderCircle";
import { CountBadge } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { openCart, useCart } from "@/lib/cart";
import { formatTaka } from "@/lib/format";
import { WithPathname } from "@/components/layout/WithPathname";

/**
 * Cart of the header: icon, number of products and total on desktop (PDF 29), a square button on phones
 * (PDF 10). It opens the drawer; on the cart page itself, and in a new tab, it is a normal link.
 */
export function CartLink({ variant }: { variant: "desktop" | "mobile" }) {
  return <WithPathname>{(pathname) => <CartLinkView pathname={pathname} variant={variant} />}</WithPathname>;
}

function CartLinkView({ variant, pathname }: { variant: "desktop" | "mobile"; pathname: string }) {
  const { cart } = useCart();
  const count = cart?.itemCount ?? 0;

  function onClick(e: MouseEvent) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || pathname === routes.cart) return;
    e.preventDefault();
    openCart();
  }

  if (variant === "mobile") {
    return (
      <Link
        href={routes.cart}
        onClick={onClick}
        aria-label={withCount(en.shell.cart, count)}
        className="relative inline-flex size-10 items-center justify-center rounded-md border border-border-strong text-ink"
      >
        <ShoppingCart size={20} strokeWidth={1.75} aria-hidden="true" />
        {count > 0 ? <CountBadge count={count} className="absolute -top-2 -right-2" /> : null}
      </Link>
    );
  }
  return (
    <Link
      href={routes.cart}
      onClick={onClick}
      aria-label={withCount(en.shell.myCart, count)}
      className="group flex items-center gap-2.5"
    >
      <HeaderCircle badge={count}>
        <ShoppingCart size={20} strokeWidth={1.75} aria-hidden="true" />
      </HeaderCircle>
      <span className="flex flex-col leading-tight" aria-hidden="true">
        <span className="text-13 text-muted">{en.shell.myCart}</span>
        <span className="font-display text-15 font-bold text-ink">{formatTaka(cart?.summary.subtotal ?? 0)}</span>
      </span>
    </Link>
  );
}
