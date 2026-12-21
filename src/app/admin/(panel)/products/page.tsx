import type { Metadata } from "next";
import { Suspense } from "react";
import { Products } from "@/components/admin/products/Products";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.products.title };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Products (PDF 15, AM-99). */
export default function ProductsPage() {
  return (
    // The filters are in the address, which is known in the browser only.
    <Suspense>
      <Products />
    </Suspense>
  );
}
