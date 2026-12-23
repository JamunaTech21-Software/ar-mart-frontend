import type { Metadata } from "next";
import { DeliveryPayments } from "@/components/admin/settings/DeliveryPayments";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.settings.delivery };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Settings › Delivery & payments (PDF 21, AM-144). */
export default function DeliveryPage() {
  return <DeliveryPayments />;
}
