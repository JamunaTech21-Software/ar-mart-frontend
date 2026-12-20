import type { Metadata } from "next";
import { Dashboard } from "@/components/admin/Dashboard";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.nav.dashboard };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Admin dashboard (PDF 12). */
export default function AdminPage() {
  return <Dashboard />;
}
