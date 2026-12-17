import type { Metadata } from "next";
import { ComingSoonCard } from "@/components/account/AccountCard";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.account.menu.wishlist };
/** AccountGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Placeholder until AM-78. */
export default function Page() {
  return <ComingSoonCard title={en.account.menu.wishlist} text={en.account.comingSoon} />;
}
