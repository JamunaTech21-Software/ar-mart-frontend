"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Heart, House, LayoutGrid, ShoppingCart, User } from "lucide-react";
import { CountBadge } from "@/components/ui";
import { cn } from "@/lib/cn";
import { en } from "@/i18n/en";
import { routes } from "@/config/store";
import { useCart } from "@/lib/cart";
import { WithPathname } from "./WithPathname";

/**
 * Bottom tab bar for phones and tablets (PDF 10): Home, Categories, raised Cart,
 * Wishlist, Account. Fixed to the bottom, 64px tall, hidden from 1024px up.
 */
const t = en.shell.tabs;

export function MobileTabBar() {
  return <WithPathname>{(pathname) => <MobileTabBarView pathname={pathname} />}</WithPathname>;
}

function MobileTabBarView({ pathname }: { pathname: string }) {
  const cartCount = useCart().cart?.itemCount ?? 0;
  const isActive = (href: string) =>
    href === routes.home ? pathname === "/" : pathname.startsWith(href.replace(/#.*$/, "")) && href !== routes.categoriesSection;

  return (
    <nav
      aria-label={en.shell.tabBar}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid h-tabbar max-w-[560px] grid-cols-5">
        <Tab href={routes.home} label={t.home} active={isActive(routes.home)} icon={<House size={22} strokeWidth={1.75} />} />
        <Tab
          href={routes.categoriesSection}
          label={t.categories}
          active={false}
          icon={<LayoutGrid size={22} strokeWidth={1.75} />}
        />
        <li className="relative flex justify-center">
          <Link
            href={routes.cart}
            aria-label={cartCount > 0 ? `${t.cart} (${cartCount})` : t.cart}
            aria-current={pathname.startsWith(routes.cart) ? "page" : undefined}
            className="absolute -top-1 inline-flex size-11 items-center justify-center rounded-pill bg-primary text-white shadow-card ring-4 ring-white"
          >
            <ShoppingCart size={20} strokeWidth={2} aria-hidden="true" />
            {cartCount > 0 ? <CountBadge count={cartCount} className="absolute -top-1.5 -right-1.5" /> : null}
          </Link>
        </li>
        <Tab href={routes.wishlist} label={t.wishlist} active={isActive(routes.wishlist)} icon={<Heart size={22} strokeWidth={1.75} />} />
        <Tab
          href={routes.account}
          label={t.account}
          active={isActive(routes.account) && !isActive(routes.wishlist)}
          icon={<User size={22} strokeWidth={1.75} />}
        />
      </ul>
    </nav>
  );
}

function Tab({ href, label, icon, active }: { href: string; label: string; icon: ReactNode; active: boolean }) {
  return (
    <li className="flex">
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex flex-1 flex-col items-center justify-center gap-1 text-12",
          active ? "font-semibold text-primary" : "text-muted hover:text-ink",
        )}
      >
        <span aria-hidden="true">{icon}</span>
        {label}
      </Link>
    </li>
  );
}
