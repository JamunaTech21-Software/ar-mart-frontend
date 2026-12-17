"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { PageFrame } from "@/components/layout/PageFrame";
import type { Crumb } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { AccountMenu, accountPages } from "./AccountMenu";

/** Layout of the account pages (PDF 09): menu on the left, page on the right; one column below 1024px. */
export function AccountShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const page = accountPages.find((p) => p.href === pathname);
  // An order is a page below "My orders".
  const orderNo = pathname.startsWith(`${routes.orders}/`) ? pathname.slice(routes.orders.length + 1) : null;
  const crumbs: Crumb[] = [{ label: en.account.title, href: routes.account }];
  if (orderNo) crumbs.push({ label: en.account.menu.orders, href: routes.orders }, { label: `#${orderNo}` });
  else if (page && page.href !== routes.account) crumbs.push({ label: page.label });
  return (
    <PageFrame crumbs={crumbs}>
      <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-6">
        <AccountMenu current={orderNo ? routes.orders : page?.href} />
        <div className="min-w-0">{children}</div>
      </div>
    </PageFrame>
  );
}
