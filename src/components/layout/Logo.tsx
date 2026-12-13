import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { en } from "@/i18n/en";
import { routes } from "@/config/store";
import logoMark from "../../../public/brand/logo-mark-192.png";

/**
 * Horizontal logo lockup used in the header (PDF 29, 10) and the footer chip (PDF 30):
 * the round AR emblem (cut from docs/design/logo.jpeg) + "AR MART" wordmark
 * (green "AR", rust "MART") + letter-spaced "ONLINE SHOP".
 */
type LogoProps = {
  variant?: "header" | "mobile" | "footer";
  className?: string;
  priority?: boolean;
};

export function Logo({ variant = "header", className, priority }: LogoProps) {
  const footer = variant === "footer";
  const markHeight = variant === "header" ? 52 : variant === "mobile" ? 42 : 40;

  return (
    <Link
      href={routes.home}
      aria-label={en.shell.homeLink}
      className={cn(
        "inline-flex shrink-0 items-center",
        footer ? "gap-2 rounded-md bg-white px-4 py-2" : "gap-2.5",
        className,
      )}
    >
      <Image
        src={logoMark}
        alt=""
        height={markHeight}
        style={{ width: "auto", height: markHeight }}
        priority={priority}
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display font-extrabold tracking-[0.01em] whitespace-nowrap",
            footer ? "text-20" : "text-24 leading-none",
          )}
        >
          <span className="text-primary">AR</span> <span className="text-rust">MART</span>
        </span>
        {footer ? null : (
          <span className="mt-1.5 pl-px font-display text-[10px] leading-none font-semibold tracking-[0.3em] whitespace-nowrap text-green-800">
            {en.shell.logoTagline}
          </span>
        )}
      </span>
    </Link>
  );
}
