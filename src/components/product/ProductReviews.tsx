"use client";

import { useState } from "react";
import { Alert, Button, RatingStars } from "@/components/ui";
import { en } from "@/i18n/en";
import { api, userMessage } from "@/lib/api";
import type { ProductReview } from "@/lib/api/product-types";
import { formatDate } from "@/lib/format";
import { REVIEWS_PER_PAGE } from "@/lib/product";

type ProductReviewsProps = {
  slug: string;
  /** First page, loaded with the product page; null when it could not be loaded. */
  initial: { reviews: ProductReview[]; hasMore: boolean } | null;
};

/** Reviews tab: newest first, "Load more" adds the next page. */
export function ProductReviews({ slug, initial }: ProductReviewsProps) {
  const [extra, setExtra] = useState<ProductReview[]>([]);
  const [page, setPage] = useState(initial ? 1 : 0);
  const [more, setMore] = useState(initial?.hasMore ?? true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadMore() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const next = page + 1;
      const { data, meta } = await api.get<ProductReview[]>(`/products/${encodeURIComponent(slug)}/reviews`, {
        query: { page: next, limit: REVIEWS_PER_PAGE },
      });
      setExtra((prev) => [...prev, ...data]);
      setPage(next);
      setMore(meta ? next < meta.totalPages : false);
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setLoading(false);
    }
  }

  // A review approved between two requests shifts the pages, so the same one can arrive twice.
  const all = [...new Map([...(initial?.reviews ?? []), ...extra].map((r) => [r.id, r])).values()];

  return (
    <>
      {all.length === 0 && !more ? <p className="text-15 text-muted">{en.productPage.noReviews}</p> : null}
      <ul aria-busy={loading}>
        {all.map((review) => (
          <li key={review.id} className="border-b border-border py-4 first:pt-0 last:border-b-0">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-pill bg-green-100 text-14 font-bold text-green-800"
              >
                {Array.from(review.authorName)[0]}
              </span>
              <div className="min-w-0">
                <p className="text-15 leading-snug font-semibold text-ink">{review.authorName}</p>
                <p className="flex flex-wrap items-center gap-x-2 text-13 text-muted">
                  <RatingStars average={review.rating} />
                  <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
                </p>
              </div>
            </div>
            {review.body ? <p className="mt-2 text-15 wrap-break-word text-ink">{review.body}</p> : null}
          </li>
        ))}
      </ul>
      {error ? (
        <Alert tone="error" className="mt-3">
          {error}
        </Alert>
      ) : null}
      {more ? (
        <div className="mt-3 flex justify-center">
          <Button size="pillSm" variant="outline" onClick={loadMore} aria-busy={loading}>
            {loading ? en.home.loading : en.home.loadMore}
          </Button>
        </div>
      ) : null}
    </>
  );
}
