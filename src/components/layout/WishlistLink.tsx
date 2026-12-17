"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { useWishlist } from "@/lib/wishlist";
import { HeaderCircle, withCount } from "./HeaderCircle";

/** Wishlist heart of the desktop header with the number of saved products (PDF 29). */
export function WishlistLink() {
  const { count } = useWishlist();
  return (
    <Link href={routes.wishlist} aria-label={withCount(en.shell.wishlist, count)} className="group">
      <HeaderCircle badge={count}>
        <Heart size={20} strokeWidth={1.75} aria-hidden="true" />
      </HeaderCircle>
    </Link>
  );
}
