import type { ReactNode } from "react";
import { Check, Clock, Truck, X } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Feedback — PDF page 32.
 * Alert: 46px min height, 10px radius, tinted background, icon + 15px text.
 * Toast: dark (forest) bar with a white message and a lime action link, toast shadow.
 */

export type AlertTone = "success" | "info" | "warning" | "error";

const tones: Record<AlertTone, { box: string; icon: ReactNode }> = {
  success: {
    box: "bg-success-bg text-success-text border border-green-100",
    icon: <Check size={18} strokeWidth={2.25} aria-hidden="true" />,
  },
  info: { box: "bg-info-bg text-info-text", icon: <Truck size={18} strokeWidth={2} aria-hidden="true" /> },
  warning: { box: "bg-warning-bg text-warning-text", icon: <Clock size={18} strokeWidth={2} aria-hidden="true" /> },
  error: { box: "bg-error-bg text-error-text", icon: <X size={18} strokeWidth={2.25} aria-hidden="true" /> },
};

type AlertProps = {
  tone: AlertTone;
  children: ReactNode;
  /** Override the default icon for the tone. */
  icon?: ReactNode;
  className?: string;
};

export function Alert({ tone, children, icon, className }: AlertProps) {
  const t = tones[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex min-h-[46px] items-center gap-3 rounded-md px-4 py-2.5 text-15", t.box, className)}
    >
      <span className="inline-flex shrink-0">{icon ?? t.icon}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

type ToastProps = {
  message: ReactNode;
  /** Optional action, e.g. a <Link> "View cart". */
  action?: ReactNode;
  className?: string;
};

export function Toast({ message, action, className }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex min-h-12 items-center gap-3 rounded-md bg-forest px-4 py-2.5 text-15 text-white shadow-toast",
        className,
      )}
    >
      <Check size={18} strokeWidth={2.25} aria-hidden="true" className="shrink-0" />
      <div className="min-w-0 flex-1">{message}</div>
      {action ? <div className="shrink-0 font-semibold text-lime [&_a]:hover:underline">{action}</div> : null}
    </div>
  );
}
