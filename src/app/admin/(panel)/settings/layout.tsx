import type { ReactNode } from "react";
import { SettingsTabs } from "@/components/admin/settings/SettingsTabs";
import { en } from "@/i18n/en";

/** Title and tab bar of every settings page (PDF 21). */
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <h1 className="mb-5 font-sans text-24 font-bold text-ink">{en.admin.settings.title}</h1>
      <SettingsTabs />
      <div className="mt-5">{children}</div>
    </>
  );
}
