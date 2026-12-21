"use client";

import Link from "next/link";
import { routes } from "@/config/store";
import { cn } from "@/lib/cn";
import { useActiveCategory } from "./ActiveCategory";
import { WithPathname } from "./WithPathname";

export type NavItem = { label: string; href: string };

/** Links in the desktop nav row; the current one is green with a 3px underline (PDF 29). */
export function CategoryNavLinks({ items }: { items: readonly NavItem[] }) {
  return <WithPathname>{(pathname) => <CategoryNavLinksView pathname={pathname} items={items} />}</WithPathname>;
}

function CategoryNavLinksView({ items, pathname }: { items: readonly NavItem[]; pathname: string }) {
  const category = useActiveCategory();

  return (
    <ul className="flex h-full min-w-0 items-stretch overflow-hidden">
      {items.map((item) => {
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href) || (category !== null && item.href === routes.category(category));
        return (
          <li key={item.href} className="flex">
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center border-b-[3px] px-2.5 pt-[3px] text-15 whitespace-nowrap transition-colors xl:px-[15px] xl:text-16",
                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
                active ? "border-primary font-semibold text-primary" : "border-transparent text-ink hover:text-primary",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
