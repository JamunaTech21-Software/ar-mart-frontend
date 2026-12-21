import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductPreview } from "@/components/admin/products/ProductPreview";
import { en } from "@/i18n/en";
import { getStoreInfo } from "@/lib/data/shell";

export const metadata: Metadata = { title: en.admin.products.preview.title };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Preview of a saved product, drafts too (AM-103). The preview reads the id from the address. */
export default async function PreviewProductPage() {
  const storeInfo = await getStoreInfo();
  return (
    <Suspense>
      <ProductPreview storeInfo={storeInfo} />
    </Suspense>
  );
}
