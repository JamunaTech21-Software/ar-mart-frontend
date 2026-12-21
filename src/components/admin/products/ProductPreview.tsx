"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { PageFrame } from "@/components/layout/PageFrame";
import { ProductView } from "@/components/product/ProductView";
import { Alert, ButtonLink } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, isApiError } from "@/lib/api";
import type { ProductDetail, ProductReview } from "@/lib/api/product-types";
import type { StoreInfo } from "@/lib/api/shell-types";
import { REVIEWS_PER_PAGE } from "@/lib/product";

const t = en.admin.products.preview;

type Loaded = { product: ProductDetail; reviews: { reviews: ProductReview[]; hasMore: boolean } };

/** The shop does not know a draft: then there are no reviews to show either. */
async function firstReviews(slug: string, signal: AbortSignal): Promise<Loaded["reviews"]> {
  try {
    const { data, meta } = await api.get<ProductReview[]>(`/products/${encodeURIComponent(slug)}/reviews`, {
      query: { page: 1, limit: REVIEWS_PER_PAGE },
      signal,
    });
    return { reviews: data, hasMore: (meta?.totalPages ?? 1) > 1 };
  } catch {
    return { reviews: [], hasMore: false };
  }
}

type ProductPreviewProps = { storeInfo: Pick<StoreInfo, "whatsappUrl" | "deliveryHighlights"> | null };

/**
 * The saved product as the shop would show it, drafts too (AM-103). The browser asks for it with the staff
 * login, so a draft never gets into the saved pages of the shop.
 */
export function ProductPreview({ storeInfo }: ProductPreviewProps) {
  const id = Number(usePathname().split("/").at(-2));
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    const mine = new AbortController();
    const { signal } = mine;
    void (async () => {
      try {
        const path = `/admin/products/${id}/preview`;
        const { data: product } = await api.get<ProductDetail>(path, { signal, cache: "no-store" });
        const reviews = await firstReviews(product.slug, signal);
        if (!signal.aborted) setLoaded({ product, reviews });
      } catch (err) {
        if (signal.aborted) return;
        if (isApiError(err) && err.isNotFound) setFailure(en.admin.products.form.notFound);
        else if (isApiError(err) && err.code === "PRODUCT_INCOMPLETE") setFailure(t.noSize);
        else setFailure(adminErrorMessage(err));
      }
    })();
    return () => mine.abort();
  }, [id]);

  const back = (
    <ButtonLink href={routes.adminProduct(id)} variant="outline" size="sm">
      {t.back}
    </ButtonLink>
  );
  if (!loaded) {
    return (
      <div className="page-container py-10">
        {failure ? (
          <>
            <Alert tone="error" className="mb-3">
              {failure}
            </Alert>
            {back}
          </>
        ) : (
          <p role="status" className="py-16 text-center text-15 text-muted">
            {en.home.loading}
          </p>
        )}
      </div>
    );
  }
  const { product, reviews } = loaded;
  const crumbs = product.breadcrumb.map((c) => ({ label: c.nameEn, href: routes.category(c.slug) }));
  return (
    <>
      <div className="page-container flex flex-wrap items-center gap-3 py-3.5">
        <Alert tone="warning" className="min-w-0 flex-1 basis-80">
          <strong>{t.title}.</strong> {t.text}
        </Alert>
        {back}
      </div>
      <PageFrame crumbs={[...crumbs, { label: product.nameEn || product.nameBn }]}>
        <ProductView product={product} reviews={reviews} storeInfo={storeInfo} preview />
      </PageFrame>
    </>
  );
}
