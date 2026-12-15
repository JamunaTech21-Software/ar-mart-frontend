import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { en } from "@/i18n/en";
import { categoryIcon } from "./CategoryIcon";

/**
 * CategoryTile — PDF 28, also the home "Shop by category" grid (PDF 01) and the
 * "All categories" menu.
 *
 * card  (default): white card, 1px border, 16px radius, 181px tall; 76px round disc
 *                  (photo, or icon on a tinted disc), name 16 semibold, "N products" 13 muted.
 * round (mobile home, PDF 10): just the 62px disc and the name below, no card, no count.
 */
export type CategoryTileData = {
  name: string;
  href: string;
  imageUrl: string | null;
  icon: string | null;
  /** Omit to hide the count line. */
  productCount?: number;
};

type CategoryTileProps = CategoryTileData & {
  variant?: "card" | "round";
  className?: string;
  /** Pass true for tiles above the fold. */
  priority?: boolean;
};

export function CategoryTile({
  name,
  href,
  imageUrl,
  icon,
  productCount,
  variant = "card",
  className,
  priority,
}: CategoryTileProps) {
  const round = variant === "round";
  const disc = round ? 62 : 76;

  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col items-center text-center",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        round
          ? "w-[68px] shrink-0 gap-2 rounded-md"
          : "h-[181px] rounded-card border border-border bg-white px-3 pt-[18px] transition-[border-color,box-shadow] hover:border-green-100 hover:shadow-card",
        className,
      )}
    >
      <Disc imageUrl={imageUrl} icon={icon} size={disc} priority={priority} />
      <span
        className={cn(
          "line-clamp-2 text-ink group-hover:text-primary",
          // As wide as the 80px step between discs, so two-word names stay on one line.
          round ? "-mx-1.5 w-20 text-12 leading-4 font-medium" : "mt-3 text-16 leading-6 font-semibold",
        )}
      >
        {name}
      </span>
      {!round && productCount !== undefined ? (
        <span className="mt-2 text-13 text-muted">{en.shell.productCount(productCount)}</span>
      ) : null}
    </Link>
  );
}

function Disc({ imageUrl, icon, size, priority }: { imageUrl: string | null; icon: string | null; size: number; priority?: boolean }) {
  if (imageUrl) {
    return (
      <span className="relative shrink-0 overflow-hidden rounded-pill bg-sand" style={{ width: size, height: size }}>
        <Image
          src={imageUrl}
          alt=""
          fill
          sizes={`${size}px`}
          priority={priority}
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </span>
    );
  }
  const { Icon, tint } = categoryIcon(icon);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-pill",
        tint === "green" ? "bg-green-50 text-primary" : "bg-peach-50 text-rust",
      )}
      style={{ width: size, height: size }}
    >
      <Icon size={size === 76 ? 26 : 28} strokeWidth={1.75} />
    </span>
  );
}
