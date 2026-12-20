import type { Metadata } from "next";
import { StaffAccounts } from "@/components/admin/settings/StaffAccounts";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.settings.staff };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Settings › Staff & roles (AM-93). */
export default function StaffPage() {
  return <StaffAccounts />;
}
