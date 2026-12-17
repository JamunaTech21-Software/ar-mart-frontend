import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/PasswordForms";
import { en } from "@/i18n/en";

export const metadata: Metadata = {
  title: en.auth.reset.title,
  robots: { index: false, follow: true },
  // The address contains the secret token, so it is never passed on to other sites.
  referrer: "no-referrer",
};

type Props = PageProps<"/account/reset-password">;

/** Opened from the link in the reset email: ?token=… */
export default function ResetPasswordPage({ searchParams }: Props) {
  return (
    <AuthShell>
      <Suspense fallback={<p className="text-15 text-muted">{en.home.loading}</p>}>
        <ResetForm searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function ResetForm({ searchParams }: Pick<Props, "searchParams">) {
  const { token } = await searchParams;
  return <ResetPasswordForm token={typeof token === "string" ? token : ""} />;
}
