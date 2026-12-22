import type { Metadata } from "next";
import { ManualOrder } from "@/components/admin/orders/ManualOrder";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.manual.metaTitle };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Manual order (button on PDF 13, AM-120). */
export default function ManualOrderPage() {
  return <ManualOrder />;
}
