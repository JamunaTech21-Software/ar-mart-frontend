import type { Metadata } from "next";
import { Suspense } from "react";
import { Customers } from "@/components/admin/customers/Customers";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.customers.title };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Customers (PDF 18, AM-128). */
export default function CustomersPage() {
  return (
    // Filters and page are in the address, which is known in the browser only.
    <Suspense>
      <Customers />
    </Suspense>
  );
}
