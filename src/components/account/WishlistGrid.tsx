"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { Alert, Button, ButtonLink, Pagination } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { api, userMessage } from "@/lib/api";
import type { ProductSummary } from "@/lib/api/product-types";
import { useWishlist } from "@/lib/wishlist";
import { AccountCard } from "./AccountCard";

const t = en.account.wishlist;
const IMAGE_SIZES = "(min-width: 1280px) 274px, (min-width: 1024px) 22vw, (min-width: 768px) 30vw, 42vw";

type Page = { page: number; products: ProductSummary[]; totalPages: number };

const hrefFor = (page: number) => (page > 1 ? `${routes.wishlist}?page=${page}` : routes.wishlist);

/** Saved products, newest first (AM-78). Clicking a heart takes the product out of the list. */
export function WishlistGrid() {
  const router = useRouter();
  const page = Math.max(1, Math.trunc(Number(useSearchParams().get("page"))) || 1);
  const { ids, loaded, version } = useWishlist();
  const [list, setList] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Loads again after every change: products of the next page move up into the gap.
  useEffect(() => {
    let current = true;
    api
      .get<ProductSummary[]>("/me/wishlist", { query: { page } })
      .then(({ data, meta }) => {
        if (!current) return;
        const totalPages = meta?.totalPages ?? 1;
        // The last product of the last page was taken out.
        if (data.length === 0 && totalPages >= 1 && page > totalPages) return router.replace(hrefFor(totalPages));
        setList({ page, products: data, totalPages });
        setError(null);
      })
      .catch((err: unknown) => current && setError(userMessage(err)));
    return () => {
      current = false;
    };
  }, [page, version, attempt, router]);

  const ready = list?.page === page ? list : null;
  const products = ready?.products.filter((p) => !loaded || ids.has(p.id)) ?? [];

  return (
    <AccountCard title={t.title} heading="h1">
      {error ? (
        <div className="mb-3.5 flex flex-col items-start gap-3.5">
          <Alert tone="error" className="w-full">
            {error}
          </Alert>
          <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>
            {en.account.tryAgain}
          </Button>
        </div>
      ) : null}
      {products.length > 0 ? (
        <ul className="grid grid-cols-2 gap-grid-gap-mobile md:grid-cols-3 md:gap-grid-gap">
          {products.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} imageSizes={IMAGE_SIZES} />
            </li>
          ))}
        </ul>
      ) : ready && ready.totalPages <= 1 ? (
        <div className="flex flex-col items-center gap-4 px-5 py-10 text-center">
          <p className="text-16 text-ink">{t.empty}</p>
          <ButtonLink href={routes.popular} variant="outline" size="sm">
            {t.browse}
          </ButtonLink>
        </div>
      ) : error ? null : (
        <p role="status" className="text-15 text-muted">
          {en.home.loading}
        </p>
      )}
      {ready ? <Pagination className="mt-7" page={page} totalPages={ready.totalPages} hrefFor={hrefFor} /> : null}
    </AccountCard>
  );
}
