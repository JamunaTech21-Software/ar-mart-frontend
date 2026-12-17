"use client";

import { useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import { getSession, subscribeSession } from "@/lib/session";

/*
 * The signed-in customer's wishlist (AM-46): which hearts are filled, and the number in the header.
 * Product data is the same for everyone, so the ids are loaded once per page load and kept here.
 */

type Wishlist = {
  ids: ReadonlySet<number>;
  count: number;
  /** False for guests, and until the list has arrived. */
  loaded: boolean;
  /** Goes up after every saved change, so the wishlist page knows when to load its list again. */
  version: number;
};

const EMPTY: Wishlist = { ids: new Set(), count: 0, loaded: false, version: 0 };

let wishlist = EMPTY;
let loadedFor: number | null = null;
let started = false;
const listeners = new Set<() => void>();

function set(next: Partial<Wishlist>) {
  wishlist = { ...wishlist, ...next };
  listeners.forEach((listener) => listener());
}

async function load() {
  const customerId = getSession().customer?.id ?? null;
  if (customerId === loadedFor) return;
  loadedFor = customerId;
  if (customerId === null) return set({ ...EMPTY, version: wishlist.version });
  try {
    const { data } = await api.get<{ productIds: number[]; count: number }>("/me/wishlist/ids");
    if (loadedFor === customerId) set({ ids: new Set(data.productIds), count: data.count, loaded: true });
  } catch {
    // The hearts stay empty; clicking one still works and brings the right count.
    if (loadedFor === customerId) loadedFor = null;
  }
}

/** Adds or removes a product. The heart changes at once and changes back when saving fails. */
export async function saveToWishlist(productId: number, inWishlist: boolean) {
  const apply = (on: boolean) => {
    const ids = new Set(wishlist.ids);
    if (on) ids.add(productId);
    else ids.delete(productId);
    return ids;
  };
  const was = wishlist.ids.has(productId);
  set({ ids: apply(inWishlist), count: Math.max(0, wishlist.count + Number(inWishlist) - Number(was)) });
  try {
    const path = `/me/wishlist/${productId}`;
    const { data } = await (inWishlist ? api.put<{ count: number }>(path) : api.delete<{ count: number }>(path));
    set({ count: data.count, version: wishlist.version + 1 });
  } catch (err) {
    set({ ids: apply(was), count: Math.max(0, wishlist.count + Number(was) - Number(inWishlist)) });
    throw err;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    subscribeSession(() => void load());
    void load();
  }
  return () => void listeners.delete(listener);
}

export const useWishlist = () =>
  useSyncExternalStore(
    subscribe,
    () => wishlist,
    () => EMPTY,
  );
