import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminMessage } from "@/components/admin/AdminMessage";
import { StoreSettings } from "@/components/admin/settings/StoreSettings";
import { settingsTabs } from "@/components/admin/settings/tabs";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.settings.title };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/**
 * /admin/settings is the Store tab (AM-145). The tabs that are not built (Notifications, Taxes & invoice) say
 * "Coming soon"; a real page replaces this as soon as its folder exists.
 */
export default async function SettingsTabPage({ params }: { params: Promise<{ tab?: string[] }> }) {
  const tab = (await params).tab ?? [];
  if (tab.length === 0) return <StoreSettings />;
  const path = [routes.adminSettings, ...tab].join("/");
  if (!settingsTabs.some(({ href }) => href === path)) notFound();
  return <AdminMessage nested {...en.admin.comingSoon} />;
}
