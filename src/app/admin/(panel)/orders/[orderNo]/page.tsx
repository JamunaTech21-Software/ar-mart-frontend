import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderPage } from "@/components/admin/orders/OrderPage";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.order.metaTitle };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** One order (PDF 14, AM-115). The order number comes from the address. */
export default function AdminOrderRoute() {
  return (
    <Suspense>
      <OrderPage />
    </Suspense>
  );
}
