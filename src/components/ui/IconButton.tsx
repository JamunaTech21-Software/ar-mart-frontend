import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Square icon button with an optional count badge — PDF page 22 (wishlist, cart).
 * 40×40, white, 1px border; badge is a 20px rust circle on the top-right corner.
 */
type IconButtonProps = Omit<ComponentProps<"button">, "aria-label" | "children"> & {
  /** Required: icon buttons have no visible text. */
  label: string;
  icon: ReactNode;
  badge?: number;
};

export function IconButton({ label, icon, badge, className, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={badge ? `${label} (${badge})` : label}
      className={cn(
        "relative inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-white text-ink",
        "hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        className,
      )}
      {...rest}
    >
      {icon}
      {badge ? <CountBadge count={badge} className="absolute -top-2 -right-2" /> : null}
    </button>
  );
}

/** The rust count circle used on the icon buttons and header icons (PDF 22, 29). */
export function CountBadge({ count, className }: { count: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-5 items-center justify-center rounded-pill bg-rust font-display text-12 leading-none font-semibold text-white",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
