import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Square icon button with an optional count badge — PDF page 22 (wishlist, cart).
 * 40×40 (sm: 34×34, the bin of a cart line, PDF 31), white, 1px border; badge is a 20px rust circle on the top-right corner.
 */
type IconButtonProps = Omit<ComponentProps<"button">, "aria-label" | "children"> & {
  /** Required: icon buttons have no visible text. */
  label: string;
  icon: ReactNode;
  badge?: number;
  size?: "md" | "sm";
};

export function IconButton({ label, icon, badge, size = "md", className, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={badge ? `${label} (${badge})` : label}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center border border-border bg-white text-ink",
        "hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        // sm: 44px touch target around the 34px button.
        size === "sm" ? "size-[34px] rounded-md before:absolute before:-inset-[5px]" : "size-10 rounded-lg",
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
