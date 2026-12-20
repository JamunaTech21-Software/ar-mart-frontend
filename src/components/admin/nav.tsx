import type { ReactNode } from "react";
import { Box, Image as ImageIcon, LayoutGrid, Store, Tag, Users } from "lucide-react";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { AdminMe, AdminPermission } from "@/lib/api/admin-types";
import { JarIcon, ReportsIcon, SettingsIcon } from "./icons";

const t = en.admin.nav;
const icon = { size: 18, strokeWidth: 2, "aria-hidden": true } as const;

export type AdminNavItem = {
  href: string;
  label: string;
  icon: ReactNode;
  /** One of these is enough to see the item. */
  needs: readonly AdminPermission[];
  /** Shows the number of pending orders. */
  pending?: boolean;
};

/** Sidebar of the admin panel, in the groups of PDF 12. */
export const adminNav: readonly { title: string; items: readonly AdminNavItem[] }[] = [
  {
    title: t.overview,
    items: [
      { href: routes.admin, label: t.dashboard, icon: <LayoutGrid {...icon} />, needs: ["dashboard"] },
      { href: routes.adminReports, label: t.reports, icon: <ReportsIcon />, needs: ["reports"] },
    ],
  },
  {
    title: t.sales,
    items: [
      { href: routes.adminOrders, label: t.orders, icon: <Box {...icon} />, needs: ["orders"], pending: true },
      { href: routes.adminCustomers, label: t.customers, icon: <Users {...icon} />, needs: ["customers"] },
      { href: routes.adminCoupons, label: t.coupons, icon: <Tag {...icon} />, needs: ["coupons"] },
    ],
  },
  {
    title: t.catalog,
    items: [
      { href: routes.adminProducts, label: t.products, icon: <JarIcon />, needs: ["products"] },
      { href: routes.adminCategories, label: t.categories, icon: <LayoutGrid {...icon} />, needs: ["categories"] },
      { href: routes.adminInventory, label: t.inventory, icon: <Store {...icon} />, needs: ["inventory"] },
    ],
  },
  {
    title: t.storefront,
    items: [
      { href: routes.adminContent, label: t.content, icon: <ImageIcon {...icon} />, needs: ["banners", "content"] },
      { href: routes.adminSettings, label: t.settings, icon: <SettingsIcon />, needs: ["settings"] },
    ],
  },
];

/** The menu item a page belongs to; "/admin/orders/AR-10482" belongs to Orders. */
export function adminNavItem(pathname: string): AdminNavItem | undefined {
  const items = adminNav.flatMap((group) => group.items);
  return items.find(
    ({ href }) => pathname === href || (href !== routes.admin && pathname.startsWith(`${href}/`)),
  );
}

export const mayUse = (admin: AdminMe, item: AdminNavItem) => item.needs.some((p) => admin.permissions.includes(p));
