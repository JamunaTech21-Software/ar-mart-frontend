import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignInCard } from "@/components/auth/SignInCard";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.auth.title, robots: { index: false, follow: true } };

/** Sign in / Register (PDF 08). */
export default function LoginPage() {
  return (
    <AuthShell>
      <SignInCard />
    </AuthShell>
  );
}
