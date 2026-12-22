import type { Metadata } from "next";
import { Suspense } from "react";
import { Coupons } from "@/components/admin/coupons/Coupons";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.coupons.title };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Coupons & offers (PDF 19, AM-132). */
export default function CouponsPage() {
  return (
    // Tab and page are in the address, which is known in the browser only.
    <Suspense>
      <Coupons />
    </Suspense>
  );
}
