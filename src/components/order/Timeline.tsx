import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import type { TimelineStep } from "@/lib/api/order-types";
import { cn } from "@/lib/cn";

export type TimelineItem = {
  key: string;
  title: string;
  text: string | null;
  state: TimelineStep["state"];
  icon: LucideIcon;
  /** A step that ended the order: red or grey, like the status pills (PDF 23). */
  ended?: "cancelled" | "returned";
  /** Under the text, e.g. "Log call" (PDF 14). */
  extra?: ReactNode;
};

const circles: Record<TimelineItem["state"], string> = {
  DONE: "bg-primary text-white",
  CURRENT: "border-2 border-rust bg-peach-25 text-rust",
  UPCOMING: "border-2 border-line bg-sand text-muted",
};

const endings = { cancelled: "bg-red text-white", returned: "bg-muted text-white" };

/** Steps of an order from top to bottom: green = done, orange = now, grey = still to come (PDF 06, 07, 14). */
export function Timeline({ items, className }: { items: readonly TimelineItem[]; className?: string }) {
  return (
    <ol className={className}>
      {items.map(({ key, title, text, state, icon: Icon, ended, extra }, i) => (
        <li key={key} aria-current={state === "CURRENT" ? "step" : undefined} className="relative flex gap-3 pb-[18px] last:pb-0">
          {i < items.length - 1 ? (
            <span
              aria-hidden="true"
              className={cn("absolute top-7 bottom-0 left-[13px] w-0.5", state === "DONE" ? "bg-primary" : "bg-border-strong")}
            />
          ) : null}
          <span className={cn("inline-flex size-7 shrink-0 items-center justify-center rounded-pill", ended ? endings[ended] : circles[state])}>
            <Icon size={14} strokeWidth={2} aria-hidden="true" />
          </span>
          <div className="min-h-12 min-w-0 flex-1 wrap-break-word">
            <p className="text-15 font-semibold text-ink">{title}</p>
            {text ? <p className="mt-0.5 text-14 whitespace-pre-line text-muted">{text}</p> : null}
            {extra}
          </div>
        </li>
      ))}
    </ol>
  );
}
