import type { Metadata } from "next";
import { ProfileForms } from "@/components/account/ProfileForms";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.account.menu.profile };
/** AccountGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

export default function ProfilePage() {
  return <ProfileForms />;
}
