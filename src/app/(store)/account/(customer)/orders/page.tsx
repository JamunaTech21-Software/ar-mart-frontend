import type { Metadata } from "next";
import { Suspense } from "react";
import { MyOrders } from "@/components/account/OrderList";
import { OrderStats } from "@/components/account/OrderStats";
import { SavedAddresses } from "@/components/account/SavedAddresses";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.account.menu.orders };
/** AccountGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** My orders, with the cards and addresses around it as in PDF 09. */
export default function OrdersPage() {
  return (
    <div className="flex flex-col gap-5">
      <OrderStats />
      <Suspense fallback={<p className="text-15 text-muted">{en.home.loading}</p>}>
        <MyOrders />
      </Suspense>
      <SavedAddresses />
    </div>
  );
}
