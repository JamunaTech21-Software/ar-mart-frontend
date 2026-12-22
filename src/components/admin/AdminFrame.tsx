"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { NoticeBar } from "@/components/layout/NoticeBar";
import { en } from "@/i18n/en";
import { useAdminSession } from "@/lib/admin-session";
import { AdminMessage } from "./AdminMessage";
import { AdminSidebar } from "./AdminSidebar";
import { AdminTopBar } from "./AdminTopBar";
import { adminNavItem, mayUse } from "./nav";

/**
 * Frame of every admin page (PDF 12): fixed sidebar (slide-in menu below 1024px), top bar, content.
 * Pages of an area this person may not use show "No access"; the API refuses their data anyway.
 */
export function AdminFrame({ children }: { children: ReactNode }) {
  const { admin } = useAdminSession();
  const item = adminNavItem(usePathname());
  if (!admin) return null;

  return (
    <div className="lg:pl-admin-sidebar">
      <div className="fixed inset-y-0 left-0 w-admin-sidebar overflow-y-auto bg-forest max-lg:hidden">
        <AdminSidebar admin={admin} />
      </div>
      <AdminTopBar admin={admin} />
      <main className="px-(--gutter) py-6 lg:px-7 lg:pt-6 lg:pb-10">
        {item && !mayUse(admin, item) ? <AdminMessage {...en.admin.noAccess} /> : children}
      </main>
      <NoticeBar place="admin" />
    </div>
  );
}
