import { routes } from "@/config/store";
import { en } from "@/i18n/en";

const t = en.admin.settings;

/** Tabs of the settings page (PDF 21). Notifications and Taxes & invoice show "Coming soon". */
export const settingsTabs = [
  { href: routes.adminSettings, label: t.store },
  { href: routes.adminSettingsDelivery, label: t.delivery },
  { href: routes.adminSettingsNotifications, label: t.notifications },
  { href: routes.adminStaff, label: t.staff },
  { href: routes.adminSettingsTaxes, label: t.taxes },
] as const;
