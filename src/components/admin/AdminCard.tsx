import type { ReactNode } from "react";

/** White card with a title line and an optional button on the right (PDF 12 to 21). */
export function AdminCard({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-card border border-border bg-white">
      <div className="flex min-h-[66px] items-center justify-between gap-3 border-b border-border px-4 md:px-5">
        <h2 className="font-sans text-16 font-bold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Classes of the admin tables (PDF 12, 13, 21). */
export const adminTable = {
  table: "w-full border-collapse text-left text-14",
  head: "border-b border-border bg-sand",
  th: "h-[41px] px-4 text-12 font-semibold tracking-[0.06em] whitespace-nowrap text-muted uppercase",
  row: "border-b border-border last:border-b-0",
  td: "h-[57px] px-4 py-2",
} as const;
