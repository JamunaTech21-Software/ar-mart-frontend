"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useOptimistic, useTransition, type ReactNode } from "react";
import { listingHref, NO_FILTERS, type ListingFilters } from "@/lib/listing";

type ListingContextValue = {
  /** The chosen filters, updated at once while the new list is still loading. */
  filters: ListingFilters;
  pending: boolean;
  /** Changes some filters and goes back to page 1. */
  apply: (patch: Partial<ListingFilters>) => void;
  /** Removes every filter; the search words and the sorting stay. */
  clear: () => void;
};

const ListingContext = createContext<ListingContextValue | null>(null);

/** Keeps the filters in the page URL: every change is a navigation, so Back and sharing work. */
export function ListingProvider({
  basePath,
  filters,
  children,
}: {
  basePath: string;
  filters: ListingFilters;
  children: ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [current, setCurrent] = useOptimistic(filters);

  function go(next: ListingFilters) {
    startTransition(() => {
      setCurrent(next);
      router.push(listingHref(basePath, next), { scroll: false });
    });
  }

  return (
    <ListingContext
      value={{
        filters: current,
        pending,
        apply: (patch) => go({ ...current, ...patch, page: 1 }),
        clear: () => go({ ...NO_FILTERS, q: current.q, sort: current.sort }),
      }}
    >
      {children}
    </ListingContext>
  );
}

export function useListing(): ListingContextValue {
  const value = use(ListingContext);
  if (!value) throw new Error("useListing must be used inside ListingProvider");
  return value;
}
