"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, LayoutGrid, LogIn, MapPin, Package, User } from "lucide-react";
import { Alert } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { userMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { signOut, useSession } from "@/lib/session";

const t = en.account;

export const accountPages = [
  { href: routes.account, label: t.menu.dashboard, Icon: LayoutGrid },
  { href: routes.orders, label: t.menu.orders, Icon: Package },
  { href: routes.addresses, label: t.menu.addresses, Icon: MapPin },
  { href: routes.wishlist, label: t.menu.wishlist, Icon: Heart },
  { href: routes.profile, label: t.menu.profile, Icon: User },
];

const item =
  "flex h-11 w-full items-center gap-2.5 rounded-md px-3.5 text-15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Customer and account menu (PDF 09). */
export function AccountMenu({ current }: { current: string | undefined }) {
  const { customer } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!customer) return null;

  async function logout() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      // Stays busy: the home page is opening.
      await signOut();
    } catch (err) {
      setError(userMessage(err));
      setBusy(false);
    }
  }

  return (
    <section aria-label={t.title} className="rounded-card border border-border bg-white p-[18px]">
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-pill bg-green-100 text-16 font-bold text-green-800"
        >
          {initials(customer.name)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-16 font-bold text-ink">{customer.name}</p>
          <p className="truncate text-14 text-muted">
            {customer.phone ? `${en.common.phonePrefix} ${customer.phone}` : customer.email}
          </p>
        </div>
      </div>
      <nav aria-label={t.title} className="mt-2.5">
        <ul>
          {accountPages.map(({ href, label, Icon }) => {
            const active = href === current;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(item, active ? "bg-green-50 font-semibold text-primary" : "text-ink hover:bg-green-50")}
                >
                  <Icon size={18} strokeWidth={2} aria-hidden="true" className="shrink-0" />
                  {label}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={logout} aria-busy={busy} className={cn(item, "text-ink hover:bg-green-50")}>
              <LogIn size={18} strokeWidth={2} aria-hidden="true" className="shrink-0" />
              {t.menu.logout}
            </button>
          </li>
        </ul>
      </nav>
      {error ? (
        <Alert tone="error" className="mt-2.5">
          {error}
        </Alert>
      ) : null}
    </section>
  );
}

/** "Rahima Akter" → "RA"; also right for names in Bangla, whose letters can be several characters. */
function initials(name: string): string {
  const letters = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  const first = (word: string) => letters.segment(word)[Symbol.iterator]().next().value?.segment ?? "";
  return name.trim().split(/\s+/).slice(0, 2).map(first).join("").toUpperCase();
}
