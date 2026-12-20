import type { Metadata } from "next";
import { AdminAuthShell } from "@/components/admin/AdminAuthShell";
import { ForgotPasswordForm } from "@/components/auth/PasswordForms";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.password.forgot.title };

/** "Forgot?" on the staff sign-in page. Not in the PDF: card and brand panel of PDF 11 (AM-87). */
export default function AdminForgotPasswordPage() {
  return (
    <AdminAuthShell>
      <ForgotPasswordForm area="staff" />
    </AdminAuthShell>
  );
}
