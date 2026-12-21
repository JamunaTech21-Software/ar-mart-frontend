import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductEditor } from "@/components/admin/products/ProductEditor";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.products.form.editTitle };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Edit product (PDF 16, AM-102). The form reads the id from the address. */
export default function EditProductPage() {
  return (
    <Suspense>
      <ProductEditor />
    </Suspense>
  );
}
