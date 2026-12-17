import type { Metadata } from "next";
import { AccountGuard } from "@/components/account/AccountGuard";

export const metadata: Metadata = { robots: { index: false, follow: true } };

/** Every page in this folder is for signed-in customers only. */
export default function CustomerLayout({ children }: LayoutProps<"/account">) {
  return <AccountGuard>{children}</AccountGuard>;
}
