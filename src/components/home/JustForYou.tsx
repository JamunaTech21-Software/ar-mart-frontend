"use client";

import { useState } from "react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { productGrid } from "@/components/catalog/product-grid";
import { Alert, Button } from "@/components/ui";
import { en } from "@/i18n/en";
import { api, userMessage } from "@/lib/api";
import type { ProductSummary } from "@/lib/api/product-types";

/**
 * "Just for you" grid (PDF 01). Page 1 comes with the page; "Load more" adds the next pages from
 * GET /home/just-for-you.
 */
export function JustForYou({ products, hasMore }: { products: ProductSummary[]; hasMore: boolean }) {
  const [extra, setExtra] = useState<ProductSummary[]>([]);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(hasMore);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadMore() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const next = page + 1;
      const { data, meta } = await api.get<ProductSummary[]>("/home/just-for-you", { query: { page: next } });
      setExtra((prev) => [...prev, ...data]);
      setPage(next);
      setMore(meta ? next < meta.totalPages : false);
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setLoading(false);
    }
  }

  // A product added between two requests shifts the pages, so the same product can arrive twice.
  const all = [...new Map([...products, ...extra].map((p) => [p.id, p])).values()];

  return (
    <>
      <ul className={productGrid} aria-busy={loading}>
        {all.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
      {error ? (
        <Alert tone="error" className="mt-5">
          {error}
        </Alert>
      ) : null}
      {more ? (
        <div className="mt-6 flex justify-center">
          <Button size="pillSm" variant="outline" onClick={loadMore} aria-busy={loading}>
            {loading ? en.home.loading : en.home.loadMore}
          </Button>
        </div>
      ) : null}
    </>
  );
}
