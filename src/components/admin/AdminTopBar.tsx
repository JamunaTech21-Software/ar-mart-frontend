"use client";

import { Bell, Search } from "lucide-react";
import { IconButton } from "@/components/ui";
import { en } from "@/i18n/en";
import { useAdminCounts } from "@/lib/admin-counts";
import type { AdminMe } from "@/lib/api/admin-types";
import { AdminMenu } from "./AdminMenu";

const t = en.admin;

/** "Rahima Akter" → "RA". Array.from keeps letters outside the basic range whole. */
function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => Array.from(word ?? "")[0] ?? "").join("").toUpperCase();
}

/** White bar above every admin page (PDF 12). Search and the list of the bell come with AM-91. */
export function AdminTopBar({ admin }: { admin: AdminMe }) {
  const { unreadNotifications } = useAdminCounts();

  return (
    <header className="sticky top-0 z-30 flex h-admin-topbar items-center gap-2.5 border-b border-border bg-white px-(--gutter) lg:px-7">
      <AdminMenu admin={admin} />
      <div className="relative min-w-0 flex-1">
        <Search
          size={16}
          strokeWidth={2}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted"
        />
        <input
          type="search"
          disabled
          aria-label={t.topBar.search}
          placeholder={t.topBar.search}
          className="h-10 w-full max-w-[420px] truncate rounded-md border border-border bg-sand pr-3.5 pl-[39px] text-14 text-ink outline-none placeholder:text-muted focus:border-primary"
        />
      </div>
      <IconButton
        label={t.topBar.notifications}
        icon={<Bell size={18} strokeWidth={2} aria-hidden="true" />}
        badge={unreadNotifications}
        disabled
      />
      <div className="flex shrink-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className="flex size-9 items-center justify-center rounded-pill bg-green-100 text-14 font-bold text-green-800"
        >
          {initials(admin.name)}
        </span>
        <p className="max-w-[180px] max-md:sr-only">
          <span className="block truncate text-14 leading-5 font-bold text-ink">{admin.name}</span>
          <span className="block text-13 leading-5 text-muted">{t.roles[admin.role]}</span>
        </p>
      </div>
    </header>
  );
}
