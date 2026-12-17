import type { Metadata } from "next";
import { AccountGuard } from "@/components/account/AccountGuard";
import { AccountShell } from "@/components/account/AccountShell";

export const metadata: Metadata = { robots: { index: false, follow: true } };

/** Every page in this folder is for signed-in customers only. */
export default function CustomerLayout({ children }: LayoutProps<"/account">) {
  return (
    <AccountGuard>
      <AccountShell>{children}</AccountShell>
    </AccountGuard>
  );
}
