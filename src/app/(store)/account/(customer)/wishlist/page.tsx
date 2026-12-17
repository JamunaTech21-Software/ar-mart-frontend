import type { Metadata } from "next";
import { Suspense } from "react";
import { WishlistGrid } from "@/components/account/WishlistGrid";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.account.menu.wishlist };
/** AccountGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

export default function WishlistPage() {
  return (
    <Suspense fallback={<p className="text-15 text-muted">{en.home.loading}</p>}>
      <WishlistGrid />
    </Suspense>
  );
}
