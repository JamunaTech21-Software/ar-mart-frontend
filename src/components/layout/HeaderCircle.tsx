import type { ReactNode } from "react";
import { CountBadge } from "@/components/ui";

/** 42px pale-green circle with an optional count badge (PDF 29). */
export function HeaderCircle({ badge = 0, children }: { badge?: number; children: ReactNode }) {
  return (
    <span className="relative inline-flex size-[42px] shrink-0 items-center justify-center rounded-pill bg-green-50 text-primary transition-colors group-hover:bg-green-100">
      {children}
      {badge > 0 ? <CountBadge count={badge} className="absolute -top-1.5 -right-1.5" /> : null}
    </span>
  );
}

export function withCount(label: string, n: number) {
  return n > 0 ? `${label} (${n})` : label;
}
