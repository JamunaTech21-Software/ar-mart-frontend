import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminMessage } from "@/components/admin/AdminMessage";
import { settingsTabs } from "@/components/admin/settings/tabs";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.settings.title };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** The settings tabs that are not built yet (Phase 9). A real page replaces this as soon as its folder exists. */
export default async function SettingsTabPage({ params }: { params: Promise<{ tab?: string[] }> }) {
  const path = [routes.adminSettings, ...((await params).tab ?? [])].join("/");
  if (!settingsTabs.some(({ href }) => href === path)) notFound();
  return <AdminMessage nested {...en.admin.comingSoon} />;
}
