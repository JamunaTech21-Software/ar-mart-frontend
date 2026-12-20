"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogIn, Store } from "lucide-react";
import { Alert } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { useAdminCounts } from "@/lib/admin-counts";
import { adminSignOut } from "@/lib/admin-session";
import { userMessage } from "@/lib/api";
import type { AdminMe } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { AdminBrand } from "./AdminBrand";
import { adminNav, adminNavItem, mayUse } from "./nav";

const t = en.admin.nav;

const row =
  "flex w-full items-center gap-[13px] rounded-lg px-[13px] text-14 font-medium hover:text-white " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-lime";

/** Content of the dark green admin menu (PDF 12). The same on desktop and in the slide-in menu. */
export function AdminSidebar({ admin }: { admin: AdminMe }) {
  const current = adminNavItem(usePathname());
  const { pendingOrders } = useAdminCounts();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function logout() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      // Stays busy: the sign-in page is opening.
      await adminSignOut();
    } catch (err) {
      setError(userMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-full flex-col bg-forest px-3.5 pt-6 pb-[18px] text-green-100">
      <Link
        href={routes.admin}
        className="rounded-md px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        <AdminBrand size="md" />
      </Link>
      <nav aria-label={t.label} className="mt-5 border-t border-footer-divider pt-[13px]">
        {adminNav.map((group) => {
          const items = group.items.filter((item) => mayUse(admin, item));
          if (items.length === 0) return null;
          return (
            <div key={group.title}>
              <p className="mt-3.5 mb-[9px] px-2.5 text-11 leading-4 font-semibold tracking-[0.14em] text-footer-text/70 uppercase">
                {group.title}
              </p>
              <ul className="flex flex-col gap-0.5">
                {items.map((item) => {
                  const active = item === current;
                  const pending = item.pending ? pendingOrders : 0;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          row,
                          "h-10",
                          active && "border-l-3 border-lime bg-green-800/50 pl-2.5 text-white",
                        )}
                      >
                        <span className="shrink-0">{item.icon}</span>
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        {pending > 0 ? (
                          <span className="flex h-[19px] min-w-6 items-center justify-center rounded-pill bg-orange px-1.5 font-display text-12 leading-none font-bold text-ink">
                            <span aria-hidden="true">{pending > 99 ? "99+" : pending}</span>
                            <span className="sr-only">{t.pendingOrders(pending)}</span>
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="mt-auto pt-6">
        {error ? (
          <Alert tone="error" className="mb-2">
            {error}
          </Alert>
        ) : null}
        {/* A full page load: the shop has its own login and its own cart. */}
        <a href={routes.home} className={cn(row, "h-10")}>
          <Store size={18} strokeWidth={2} aria-hidden="true" />
          {t.viewStore}
        </a>
        <button type="button" aria-disabled={busy} onClick={() => void logout()} className={cn(row, "h-10")}>
          <LogIn size={18} strokeWidth={2} aria-hidden="true" />
          {t.logout}
        </button>
      </div>
    </div>
  );
}
