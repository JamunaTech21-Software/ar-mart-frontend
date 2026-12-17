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
  const page = pathname === routes.account ? undefined : accountPages.find((p) => p.href === pathname);
  const crumbs: Crumb[] = page
    ? [{ label: en.account.title, href: routes.account }, { label: page.label }]
    : [{ label: en.account.title }];
  return (
    <PageFrame crumbs={crumbs}>
      <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-6">
        <AccountMenu pathname={pathname} />
        <div className="min-w-0">{children}</div>
      </div>
    </PageFrame>
  );
}
