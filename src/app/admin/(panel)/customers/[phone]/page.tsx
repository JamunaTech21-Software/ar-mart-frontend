import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomerPage } from "@/components/admin/customers/CustomerPage";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.customer.metaTitle };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** One customer (AM-129). The phone number comes from the address. */
export default function AdminCustomerRoute() {
  return (
    <Suspense>
      <CustomerPage />
    </Suspense>
  );
}
