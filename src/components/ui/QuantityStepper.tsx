"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { en } from "@/i18n/en";

/**
 * Quantity stepper — PDF page 26.
 * lg: 114×52 (product detail, PDF 03), md: 114×40, sm: 98×32 (cart rows, mini cart).
 * card: as wide and high as the "Add to cart" button it replaces on product cards (not in the PDF).
 * White, 1px border-strong, 10px radius; green − / + and the number in the middle.
 */
type QuantityStepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: "lg" | "md" | "sm" | "card";
  /** Says which product it is when there are several on a page. */
  label?: string;
  disabled?: boolean;
  className?: string;
};

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  size = "md",
  label = en.quantity.label,
  disabled = false,
  className,
}: QuantityStepperProps) {
  const sm = size === "sm";
  const btn = cn(
    "inline-flex h-full items-center justify-center text-primary",
    // PDF 26 keeps the − green even at the minimum, so no disabled colour change.
    "disabled:cursor-not-allowed",
    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
    sm ? "w-8" : "w-10",
    // Keeps a 44px touch target on phones.
    size === "card" && "relative before:absolute before:inset-x-0 before:-inset-y-1 md:before:hidden",
  );
  const iconSize = sm ? 14 : 16;

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-between border border-border-strong bg-white",
        size === "lg" && "h-[52px] w-[114px] rounded-lg",
        size === "md" && "h-stepper w-[114px] rounded-md",
        size === "card" && "h-9 w-full rounded-md md:h-10 md:rounded-lg",
        sm && "h-stepper-sm w-[98px] rounded-sm",
        className,
      )}
    >
      <button
        type="button"
        className={btn}
        aria-label={en.quantity.decrease}
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        <Minus size={iconSize} strokeWidth={2.25} aria-hidden="true" />
      </button>
      <output
        aria-live="polite"
        className={cn("min-w-0 flex-1 text-center font-display font-semibold text-ink", sm ? "text-14" : "text-15")}
      >
        {value}
      </output>
      <button
        type="button"
        className={btn}
        aria-label={en.quantity.increase}
        disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        <Plus size={iconSize} strokeWidth={2.25} aria-hidden="true" />
      </button>
    </div>
  );
}
