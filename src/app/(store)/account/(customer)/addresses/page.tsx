import type { Metadata } from "next";
import { Suspense } from "react";
import { AddressBook } from "@/components/account/AddressBook";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.account.menu.addresses };
/** AccountGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

export default function AddressesPage() {
  return (
    <Suspense fallback={<p className="text-15 text-muted">{en.home.loading}</p>}>
      <AddressBook />
    </Suspense>
  );
}
