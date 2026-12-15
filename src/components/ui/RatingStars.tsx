import { Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { en } from "@/i18n/en";

/**
 * Five rating stars, optionally followed by the review count — PDF 27, 01.
 * The design only uses whole stars, so the average is rounded; screen readers get the exact value.
 */
type RatingStarsProps = {
  average: number;
  /** Review count, shown as "(128)". Omit to hide it. */
  count?: number;
  className?: string;
};

const STARS = [1, 2, 3, 4, 5] as const;

export function RatingStars({ average, count, className }: RatingStarsProps) {
  const filled = Math.round(average);
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className="sr-only">{en.rating.label(average, count)}</span>
      <span aria-hidden="true" className="inline-flex items-center gap-0.5">
        {STARS.map((n) => (
          <Star key={n} size={13} strokeWidth={0} className={cn("fill-current", n <= filled ? "text-orange" : "text-orange/25")} />
        ))}
      </span>
      {count !== undefined ? (
        <span aria-hidden="true" className="text-13 text-muted">
          ({count})
        </span>
      ) : null}
    </span>
  );
}
