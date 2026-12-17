import type { Metadata } from "next";
import { RecentOrders } from "@/components/account/OrderList";
import { OrderStats } from "@/components/account/OrderStats";
import { SavedAddresses } from "@/components/account/SavedAddresses";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.account.title };
/** AccountGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Dashboard (PDF 09): order numbers, the newest orders and the saved addresses. */
export default function AccountPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="sr-only">{en.account.title}</h1>
      <OrderStats />
      <RecentOrders />
      <SavedAddresses />
    </div>
  );
}
