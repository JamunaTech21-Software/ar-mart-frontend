"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { en } from "@/i18n/en";
import { cn } from "@/lib/cn";
import { settingsTabs } from "./tabs";

/** Tab bar of the settings page (PDF 21). Every tab has its own address, so these are links. */
export function SettingsTabs() {
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);

  // On phones the bar scrolls sideways: the open tab must be in view.
  useEffect(() => {
    const bar = ref.current;
    const current = bar?.querySelector<HTMLElement>("[aria-current]");
    if (bar && current) bar.scrollLeft = current.offsetLeft - (bar.clientWidth - current.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav
      ref={ref}
      aria-label={en.admin.settings.tabsLabel}
      className="relative flex overflow-x-auto rounded-t-card border border-border bg-white px-3 [scrollbar-width:none]"
    >
      {settingsTabs.map(({ href, label }) => {
        const current = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex h-[51px] shrink-0 items-center border-b-3 px-[18px] text-15 font-semibold whitespace-nowrap",
              "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
              current ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
