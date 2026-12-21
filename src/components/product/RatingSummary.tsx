import { RatingStars } from "@/components/ui";
import { en } from "@/i18n/en";
import type { ProductDetail } from "@/lib/api/product-types";
import { WriteReview } from "./WriteReview";

/** Average rating, the 5-to-1-star bars and "Write a review" (PDF 03). */
export function RatingSummary({
  slug,
  rating,
  preview,
}: {
  slug: string;
  rating: ProductDetail["rating"];
  /** The button is shown but does nothing. */
  preview: boolean;
}) {
  return (
    <div className="rounded-card border border-border bg-peach-25 p-4 md:p-6">
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="font-display text-42 font-medium text-green-800">
          {rating.average.toFixed(1)}
        </span>
        <div>
          <RatingStars average={rating.average} />
          <p className="text-14 text-muted">{en.productPage.reviewCount(rating.count)}</p>
        </div>
      </div>
      <ul className="mt-[7px] flex flex-col gap-2">
        {rating.breakdown.map((row) => (
          <li key={row.stars} className="relative grid grid-cols-[24px_1fr_42px] items-center text-14 leading-5">
            <span className="sr-only">{en.productPage.starsShare(row.stars, row.percent)}</span>
            <span aria-hidden="true" className="text-ink">
              {row.stars}
            </span>
            <span aria-hidden="true" className="h-2 overflow-hidden rounded-pill bg-sand">
              <span className="block h-full rounded-pill bg-orange" style={{ width: `${row.percent}%` }} />
            </span>
            <span aria-hidden="true" className="text-right text-muted">
              {row.percent}%
            </span>
          </li>
        ))}
      </ul>
      <div inert={preview}>
        <WriteReview slug={slug} />
      </div>
    </div>
  );
}
