import { en } from "@/i18n/en";
import type { AdminMe } from "@/lib/api/admin-types";
import { AdminBell } from "./AdminBell";
import { AdminMenu } from "./AdminMenu";
import { AdminSearch } from "./AdminSearch";

const t = en.admin;

/** "Rahima Akter" → "RA". Array.from keeps letters outside the basic range whole. */
function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => Array.from(word ?? "")[0] ?? "").join("").toUpperCase();
}

/** White bar above every admin page (PDF 12). */
export function AdminTopBar({ admin }: { admin: AdminMe }) {
  return (
    <header className="sticky top-0 z-30 flex h-admin-topbar items-center gap-2.5 border-b border-border bg-white px-(--gutter) lg:px-7">
      <AdminMenu admin={admin} />
      <AdminSearch />
      <AdminBell />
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
