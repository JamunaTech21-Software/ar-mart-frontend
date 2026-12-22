import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Buttons — PDF page 22.
 * Variants: primary (green, buying), accent (orange, the one urgent action),
 * outline (secondary), text, danger, dangerOutline ("Cancel order", PDF 14), whatsapp (PDF 03). Disabled = "out of stock" look.
 * Sizes: lg 52px (product page, PDF 03), md 44px (storefront), sm 34px (admin "Save" / "Export"),
 * pill 52px ("SHOP NOW"), pillSm 44px ("Load more", PDF 01), hero 52px / 33px on phones, card 40px / 36px on phones (product cards, PDF 27, 10).
 */
export type ButtonVariant = "primary" | "accent" | "outline" | "text" | "danger" | "dangerOutline" | "whatsapp";
export type ButtonSize = "lg" | "md" | "sm" | "pill" | "pillSm" | "hero" | "card";

type StyleProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  iconStart?: ReactNode;
  iconEnd?: ReactNode;
};

const base =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[filter,background-color] select-none " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary " +
  "disabled:cursor-not-allowed aria-disabled:cursor-not-allowed aria-disabled:pointer-events-none";

const sizes: Record<ButtonSize, string> = {
  lg: "h-[52px] rounded-lg px-3 text-18",
  md: "h-control rounded-lg px-5 text-16",
  sm: "h-[34px] rounded-sm px-3.5 text-14",
  pill: "h-[52px] rounded-pill px-7 text-20",
  pillSm: "h-control rounded-pill px-5 text-15",
  // hero and card: the ::before keeps a 44px touch target on phones.
  hero: "relative h-[33px] rounded-pill px-3.5 text-13 before:absolute before:inset-x-0 before:-inset-y-1.5 md:h-[52px] md:px-7 md:text-16 md:before:hidden",
  card: "relative h-9 rounded-md px-2.5 text-13 before:absolute before:inset-x-0 before:-inset-y-1 md:h-10 md:rounded-lg md:text-14 md:before:hidden",
};

const variants: Record<ButtonVariant, string> = {
  primary: "bg-primary text-white hover:brightness-95",
  accent: "bg-orange text-ink hover:brightness-95",
  outline: "border-[1.5px] border-primary bg-white text-primary hover:bg-green-50",
  text: "bg-transparent text-ink hover:text-primary",
  danger: "bg-red text-white hover:brightness-95",
  dangerOutline: "border-[1.5px] border-red bg-white text-red hover:bg-error-bg",
  whatsapp: "border-[1.5px] border-whatsapp bg-white text-whatsapp hover:bg-green-50",
};

/** "Out of stock" style from PDF 22; product cards use the outline version (PDF 27). */
const disabledLook = "bg-primary-disabled text-white border-transparent hover:brightness-100";
const disabledOutlineLook = "border-[1.5px] border-primary-disabled bg-white text-primary-disabled";

export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth,
  disabled,
  className,
}: StyleProps & { disabled?: boolean; className?: string }): string {
  return cn(
    base,
    sizes[size],
    disabled && variant === "outline" ? disabledOutlineLook : variants[variant],
    disabled && variant !== "outline" && disabledLook,
    fullWidth && "w-full",
    className,
  );
}

function Content({ iconStart, iconEnd, children }: StyleProps & { children?: ReactNode }) {
  return (
    <>
      {iconStart}
      {children}
      {iconEnd}
    </>
  );
}

export type ButtonProps = StyleProps & ComponentProps<"button">;

export function Button({
  variant,
  size,
  fullWidth,
  iconStart,
  iconEnd,
  className,
  disabled,
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={buttonClasses({ variant, size, fullWidth, disabled, className })}
      {...rest}
    >
      <Content iconStart={iconStart} iconEnd={iconEnd}>
        {children}
      </Content>
    </button>
  );
}

export type ButtonLinkProps = StyleProps & ComponentProps<typeof Link>;

export function ButtonLink({
  variant,
  size,
  fullWidth,
  iconStart,
  iconEnd,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={buttonClasses({ variant, size, fullWidth, className })} {...rest}>
      <Content iconStart={iconStart} iconEnd={iconEnd}>
        {children}
      </Content>
    </Link>
  );
}
