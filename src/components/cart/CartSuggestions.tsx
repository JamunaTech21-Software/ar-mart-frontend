"use client";

import { useEffect, useState } from "react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { productRow } from "@/components/catalog/product-grid";
import { SectionHeader } from "@/components/home/SectionHeader";
import { en } from "@/i18n/en";
import { api } from "@/lib/api";
import type { ProductSummary } from "@/lib/api/product-types";

/** "You may also like" (PDF 04). The API sends eight: the spare ones replace a product that goes into the cart. */
export function CartSuggestions({ inCart }: { inCart: number[] }) {
  const [products, setProducts] = useState<ProductSummary[]>([]);

  useEffect(() => {
    let current = true;
    api
      .get<ProductSummary[]>("/cart/suggestions")
      .then(({ data }) => current && setProducts(data))
      // Only an extra: the cart works without it.
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, []);

  const shown = products.filter((p) => !inCart.includes(p.id)).slice(0, 4);
  if (shown.length === 0) return null;
  return (
    <section className="mt-[26px]">
      <SectionHeader title={en.cart.suggestions} />
      <ul className={productRow}>
        {shown.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}
