"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, Button, ButtonLink } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, isApiError } from "@/lib/api";
import type { AdminBrand, AdminCategory, AdminProduct } from "@/lib/api/admin-types";
import { ProductForm } from "./ProductForm";

const t = en.admin.products.form;

type Lists = { categories: AdminCategory[]; brands: AdminBrand[] };
/** `key` changes only when another product is loaded, not when a new one gets its id by saving. */
type Loaded = { key: number; product: AdminProduct | null };
type Failure = { text: string; notFound: boolean };

/**
 * Loads what the product form needs (PDF 16). The id comes from the address: after a new product was saved
 * the address changes from /new to its own without leaving the form.
 */
export function ProductEditor() {
  const id = Number(usePathname().split("/").pop()) || null;
  const [lists, setLists] = useState<Lists | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(id === null ? { key: 0, product: null } : null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [seenId, setSeenId] = useState(id);

  if (id !== seenId) {
    setSeenId(id);
    if (id !== (loaded?.product?.id ?? null)) {
      setFailure(null);
      setAttempt(attempt + 1);
      setLoaded(id === null ? { key: attempt + 1, product: null } : null);
    }
  }

  const needsProduct = id !== null && !loaded;
  const needsLists = !lists;
  useEffect(() => {
    if (!needsProduct && !needsLists) return;
    const mine = new AbortController();
    const { signal } = mine;
    void (async () => {
      try {
        const [categories, brands, product] = await Promise.all([
          needsLists ? api.get<AdminCategory[]>("/admin/categories", { signal }) : null,
          needsLists ? api.get<AdminBrand[]>("/admin/brands", { signal }) : null,
          needsProduct ? api.get<AdminProduct>(`/admin/products/${id}`, { signal }) : null,
        ]);
        if (signal.aborted) return;
        if (categories && brands) setLists({ categories: categories.data, brands: brands.data });
        if (product) setLoaded({ key: attempt, product: product.data });
        setFailure(null);
      } catch (err) {
        if (signal.aborted) return;
        const notFound = isApiError(err) && err.isNotFound;
        setFailure({ text: notFound ? t.notFound : adminErrorMessage(err), notFound });
      }
    })();
    return () => mine.abort();
  }, [id, needsProduct, needsLists, attempt]);

  if (failure) {
    return (
      <>
        <h1 className="mb-5 font-sans text-24 font-bold text-ink">{en.admin.products.title}</h1>
        <Alert tone="error">{failure.text}</Alert>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {failure.notFound ? null : (
            <Button variant="outline" size="sm" onClick={() => setAttempt(attempt + 1)}>
              {en.account.tryAgain}
            </Button>
          )}
          <ButtonLink href={routes.adminProducts} variant="outline" size="sm">
            {t.toProducts}
          </ButtonLink>
        </div>
      </>
    );
  }
  if (!loaded || !lists) {
    return (
      <p role="status" className="py-16 text-center text-15 text-muted">
        {en.home.loading}
      </p>
    );
  }
  return (
    <ProductForm
      key={loaded.key}
      product={loaded.product}
      categories={lists.categories}
      brands={lists.brands}
      onBrandAdded={(brand) =>
        setLists({ ...lists, brands: [...lists.brands, brand].sort((a, b) => a.name.localeCompare(b.name)) })
      }
      onSaved={(product) => {
        setLoaded({ ...loaded, product });
        if (id === null) window.history.replaceState(null, "", routes.adminProduct(product.id));
      }}
      onReload={() => {
        setAttempt(attempt + 1);
        setLoaded(null);
      }}
    />
  );
}
