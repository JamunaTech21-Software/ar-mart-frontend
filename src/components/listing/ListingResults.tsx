"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui";
import { en } from "@/i18n/en";
import { cn } from "@/lib/cn";
import { listingHref, NO_FILTERS } from "@/lib/listing";
import { useListing } from "./ListingProvider";

/** Fades the current products while the next list loads. */
export function ListingResults({ children }: { children: ReactNode }) {
  const { pending } = useListing();
  return (
    <div aria-busy={pending} className={cn("mt-[18px] transition-opacity", pending && "opacity-60")}>
      {children}
    </div>
  );
}

/** For an empty list; hidden when there are only search words, as there is nothing to clear. */
export function ClearFiltersButton() {
  const { filters, clear } = useListing();
  const { q, sort } = filters;
  if (listingHref("", { ...filters, page: 1 }) === listingHref("", { ...NO_FILTERS, q, sort })) return null;
  return (
    <Button variant="outline" size="sm" onClick={clear}>
      {en.listing.clearAll}
    </Button>
  );
}
