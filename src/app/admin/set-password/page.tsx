import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminAuthShell } from "@/components/admin/AdminAuthShell";
import { ResetPasswordForm } from "@/components/auth/PasswordForms";
import { en } from "@/i18n/en";

export const metadata: Metadata = {
  title: en.admin.password.reset.title,
  // The address contains the secret token, so it is never passed on to other sites.
  referrer: "no-referrer",
};

type Props = PageProps<"/admin/set-password">;

/** Opened from the link for a forgotten password or a new staff member: ?token=… */
export default function AdminSetPasswordPage({ searchParams }: Props) {
  return (
    <AdminAuthShell>
      <Suspense fallback={<p className="text-15 text-muted">{en.home.loading}</p>}>
        <SetForm searchParams={searchParams} />
      </Suspense>
    </AdminAuthShell>
  );
}

async function SetForm({ searchParams }: Pick<Props, "searchParams">) {
  const { token } = await searchParams;
  return <ResetPasswordForm area="staff" token={typeof token === "string" ? token : ""} />;
}
