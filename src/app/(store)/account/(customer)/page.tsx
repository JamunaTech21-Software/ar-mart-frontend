import type { Metadata } from "next";
import { ProfileCard } from "@/components/account/ProfileCard";
import { PageFrame } from "@/components/layout/PageFrame";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.account.title };
/** AccountGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** My account (PDF 09): the customer and Logout. The menu and the dashboard follow in AM-49. */
export default function AccountPage() {
  return (
    <PageFrame crumbs={[{ label: en.account.title }]}>
      <h1 className="sr-only">{en.account.title}</h1>
      <ProfileCard />
    </PageFrame>
  );
}
