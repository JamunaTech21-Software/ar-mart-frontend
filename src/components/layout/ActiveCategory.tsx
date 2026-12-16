"use client";

import { useEffect, useSyncExternalStore } from "react";

/*
 * Lets a page inside a category (a product) mark that category in the header nav (PDF 03).
 * The header lives in the layout, so it cannot read this from the page or the URL.
 */
let active: string | null = null;
const listeners = new Set<() => void>();

function set(slug: string | null) {
  active = slug;
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export function useActiveCategory(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => active,
    () => null,
  );
}

export function ActiveCategory({ slug }: { slug: string }) {
  useEffect(() => {
    set(slug);
    return () => set(null);
  }, [slug]);
  return null;
}
