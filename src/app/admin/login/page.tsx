import type { Metadata } from "next";
import { AdminAuthShell } from "@/components/admin/AdminAuthShell";
import { AdminSignIn } from "@/components/admin/AdminSignIn";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.login.title };

/** Staff sign-in (PDF 11). */
export default function AdminLoginPage() {
  return (
    <AdminAuthShell>
      <AdminSignIn />
    </AdminAuthShell>
  );
}
