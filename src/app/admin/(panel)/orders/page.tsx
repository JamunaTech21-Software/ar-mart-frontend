import type { Metadata } from "next";
import { Suspense } from "react";
import { Orders } from "@/components/admin/orders/Orders";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.orders.title };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Orders (PDF 13, AM-111). */
export default function OrdersPage() {
  return (
    // Tab, filters and page are in the address, which is known in the browser only.
    <Suspense>
      <Orders />
    </Suspense>
  );
}
