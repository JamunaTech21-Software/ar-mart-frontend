import type { Metadata } from "next";
import { SavedAddresses } from "@/components/account/SavedAddresses";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.account.title };
/** AccountGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Dashboard (PDF 09). The order numbers and the order table follow in Phase 4. */
export default function AccountPage() {
  return (
    <>
      <h1 className="sr-only">{en.account.title}</h1>
      <SavedAddresses />
    </>
  );
}
