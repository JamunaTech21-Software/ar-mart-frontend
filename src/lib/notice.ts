"use client";

import { useSyncExternalStore } from "react";

/* One short message over the page, for buttons without a place of their own for it (hearts, add to cart). */

export type Notice = { id: number; kind: "error" | "warning" | "addedToCart"; message: string };

let notice: Notice | null = null;
let nextId = 1;
const listeners = new Set<() => void>();

function set(next: Notice | null) {
  notice = next;
  listeners.forEach((listener) => listener());
}

const show = (kind: Notice["kind"]) => (message: string) => set({ id: nextId++, kind, message });
export const showError = show("error");
export const showWarning = show("warning");
export const showAddedToCart = show("addedToCart");
export const clearNotice = () => set(null);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useNotice = () =>
  useSyncExternalStore(
    subscribe,
    () => notice,
    () => null,
  );
