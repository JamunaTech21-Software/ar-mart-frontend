"use client";

import { useSyncExternalStore } from "react";
import { api, isApiError, type ApiResult } from "@/lib/api";
import type { Cart } from "@/lib/api/cart-types";
import { clearNotice } from "@/lib/notice";

/*
 * The visitor's cart (AM-61), for guests and customers alike: the API finds it by cookie. Every answer is
 * the whole cart with current prices, so nothing is calculated here. Signing in and out load a new page,
 * which loads the cart again.
 */

type CartState = {
  cart: Cart | null;
  /** The last attempt to load the cart failed. */
  failed: boolean;
  drawerOpen: boolean;
  /** Line id → quantity chosen but not saved yet; 0 = being removed. */
  wanted: ReadonlyMap<number, number>;
  /** Lines whose quantity the API lowered to what is left. It says so once, so it is kept until seen. */
  reduced: ReadonlySet<number>;
};

const EMPTY: CartState = { cart: null, failed: false, drawerOpen: false, wanted: new Map(), reduced: new Set() };

let state = EMPTY;
let started = false;
const listeners = new Set<() => void>();

function set(next: Partial<CartState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

/** One request at a time, so an older answer never replaces a newer one. */
let queue: Promise<unknown> = Promise.resolve();

function send(request: () => Promise<ApiResult<Cart, unknown>>): Promise<void> {
  const result = queue.then(async () => {
    const { data } = await request().catch((err: unknown) => {
      // The login has ended and the API has dropped its cookies: go on as a guest.
      if (isApiError(err) && err.isUnauthorized) return request();
      throw err;
    });
    const lowered = data.items.filter((line) => line.issue === "QUANTITY_REDUCED").map((line) => line.id);
    set({
      cart: data,
      failed: false,
      ...(lowered.length > 0 ? { reduced: new Set([...state.reduced, ...lowered]) } : {}),
    });
  });
  queue = result.catch(() => undefined);
  return result;
}

export async function loadCart() {
  try {
    await send(() => api.get<Cart>("/cart"));
  } catch {
    set({ failed: true });
  }
}

export const addToCart = (variantId: number, quantity: number) =>
  send(() => api.post<Cart>("/cart/items", { variantId, quantity }));

function setWanted(lineId: number, quantity: number | null) {
  const wanted = new Map(state.wanted);
  if (quantity === null) wanted.delete(lineId);
  else wanted.set(lineId, quantity);
  set({ wanted });
}

const saving = new Map<number, Promise<void>>();

/** Saves the newest choice; clicks made while a request is under way are sent together afterwards. */
async function saveWanted(lineId: number) {
  try {
    for (;;) {
      const quantity = state.wanted.get(lineId);
      if (quantity === undefined) return;
      const path = `/cart/items/${lineId}`;
      await send(() => (quantity === 0 ? api.delete<Cart>(path) : api.patch<Cart>(path, { quantity })));
      if (state.wanted.get(lineId) === quantity) return setWanted(lineId, null);
    }
  } catch (err) {
    setWanted(lineId, null);
    void loadCart();
    throw err;
  }
}

/** Sets a line's quantity; 0 removes the line. */
export function setLineQuantity(lineId: number, quantity: number): Promise<void> {
  setWanted(lineId, quantity);
  const running = saving.get(lineId);
  if (running) return running;
  const save = saveWanted(lineId).finally(() => saving.delete(lineId));
  saving.set(lineId, save);
  return save;
}

export function openCart() {
  clearNotice();
  set({ drawerOpen: true });
  void loadCart();
}

export function closeCart() {
  if (state.drawerOpen) set({ drawerOpen: false, reduced: new Set() });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    void loadCart();
    // "Back" can show a page as it was before the cart changed.
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) void loadCart();
    });
  }
  return () => void listeners.delete(listener);
}

export const useCart = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY,
  );
