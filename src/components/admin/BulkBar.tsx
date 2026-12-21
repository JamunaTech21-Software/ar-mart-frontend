import type { ReactNode } from "react";
import { en } from "@/i18n/en";

/** Green bar with the actions for the ticked rows of a table (PDF 13). */
export function BulkBar({ count, children }: { count: number; children: ReactNode }) {
  return (
    <div className="flex min-h-16 flex-wrap items-center gap-2.5 border-t border-border bg-green-50 px-4 py-3">
      <p aria-live="polite" className="text-14 font-semibold text-ink">
        {en.admin.selected(count)}
      </p>
      {children}
    </div>
  );
}
