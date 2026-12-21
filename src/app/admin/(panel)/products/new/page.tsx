import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductEditor } from "@/components/admin/products/ProductEditor";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.products.form.addTitle };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Add product (PDF 16, AM-102). */
export default function NewProductPage() {
  return (
    <Suspense>
      <ProductEditor />
    </Suspense>
  );
}
