"use client";

import { useSyncExternalStore } from "react";
import { api, isApiError, type ApiResult } from "@/lib/api";
import type { Cart } from "@/lib/api/cart-types";
import type { CheckoutQuote, DeliveryZone } from "@/lib/api/checkout-types";
import type { Reorder } from "@/lib/api/order-types";
import { clearNotice } from "@/lib/notice";

/*
 * The visitor's cart (AM-61), for guests and customers alike: the API finds it by cookie. Every answer is
 * the whole cart with current prices, so nothing is calculated here. Signing in and out load a new page,
 * which loads the cart again.
 *
 * While the checkout knows the address, every answer is followed by a quote for it (AM-63), so the delivery
 * charge and the total always belong to the cart on the screen.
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
  /** A coupon that stopped working; also told only once. */
  couponRemoved: Cart["couponRemoved"];
  /** What "Order again" could not put into the cart; shown in the open drawer. */
  missing: readonly string[];
  /** Delivery zone of the address in the checkout. */
  zone: DeliveryZone | null;
  /** Requests under way. */
  pending: number;
};

const EMPTY: CartState = {
  cart: null,
  failed: false,
  drawerOpen: false,
  wanted: new Map(),
  reduced: new Set(),
  couponRemoved: null,
  missing: [],
  zone: null,
  pending: 0,
};

let state = EMPTY;
let deliveryThana: number | null = null;
let started = false;
const listeners = new Set<() => void>();

function set(next: Partial<CartState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

/** One request at a time, so an older answer never replaces a newer one. */
let queue: Promise<unknown> = Promise.resolve();

async function ask<T>(request: () => Promise<ApiResult<T, unknown>>): Promise<T> {
  const { data } = await request().catch((err: unknown) => {
    // The login has ended and the API has dropped its cookies: go on as a guest.
    if (isApiError(err) && err.isUnauthorized) return request();
    throw err;
  });
  return data;
}

/** The newest cart, with the delivery charge when the address is known. */
async function fetchCart(): Promise<{ cart: Cart; zone: DeliveryZone | null }> {
  const thanaId = deliveryThana;
  if (thanaId === null) return { cart: await ask(() => api.get<Cart>("/cart")), zone: null };
  return ask(() => api.get<CheckoutQuote>("/checkout/quote", { query: { thanaId } }));
}

/** Keeps what the API says only once. */
function keepNotices(cart: Cart) {
  const lowered = cart.items.filter((line) => line.issue === "QUANTITY_REDUCED").map((line) => line.id);
  if (lowered.length > 0) set({ reduced: new Set([...state.reduced, ...lowered]) });
  if (cart.couponRemoved) set({ couponRemoved: cart.couponRemoved });
  else if (cart.coupon) set({ couponRemoved: null });
}

/** Makes a change, or only loads the cart when there is none. */
function send(change?: () => Promise<ApiResult<Cart, unknown>>): Promise<void> {
  set({ pending: state.pending + 1 });
  const result = queue
    .then(async () => {
      const changed = change && (await ask(change));
      if (changed) keepNotices(changed);
      if (changed && deliveryThana === null) return set({ cart: changed, zone: null, failed: false });
      try {
        const next = await fetchCart();
        keepNotices(next.cart);
        set({ ...next, failed: false });
      } catch (err) {
        if (!changed) throw err;
        // The change is saved; only the delivery charge is missing.
        set({ cart: changed, zone: null, failed: true });
      }
    })
    .finally(() => set({ pending: state.pending - 1 }));
  queue = result.catch(() => undefined);
  return result;
}

export async function loadCart() {
  try {
    await send();
  } catch {
    set({ failed: true });
  }
}

/** The thana of the address in the checkout; null when it is not known, or when leaving the checkout. */
export function deliverTo(thanaId: number | null) {
  if (thanaId === deliveryThana) return;
  deliveryThana = thanaId;
  set({ zone: null });
  void loadCart();
}

/** The cart that came with a refused order; it already has the delivery charge. */
export function showCart(cart: Cart) {
  keepNotices(cart);
  set({ cart });
}

/** The cart line of a variant, with the quantity that was chosen last. */
function findLine({ cart, wanted }: CartState, variantId: number) {
  const line = cart?.items.find((item) => item.variant.id === variantId);
  return { line, quantity: line ? (wanted.get(line.id) ?? line.quantity) : 0 };
}

export const quantityInCart = (variantId: number) => findLine(state, variantId).quantity;
export const useLine = (variantId: number) => findLine(useCart(), variantId);

export const addToCart = (variantId: number, quantity: number) =>
  send(() => api.post<Cart>("/cart/items", { variantId, quantity }));

/** "Order again": adds the products of an earlier order (AM-68). */
export async function reorder(orderNo: string): Promise<Omit<Reorder, "cart">> {
  const found: Omit<Reorder, "cart"> = { addedCount: 0, problems: [] };
  await send(async () => {
    const { data, ...rest } = await api.post<Reorder>(`/me/orders/${encodeURIComponent(orderNo)}/reorder`);
    found.addedCount = data.addedCount;
    found.problems = data.problems;
    return { ...rest, data: data.cart };
  });
  return found;
}

export const clearCart = () => send(() => api.delete<Cart>("/cart"));

export const applyCoupon = (code: string) => send(() => api.post<Cart>("/cart/coupon", { code }));
export const removeCoupon = () => send(() => api.delete<Cart>("/cart/coupon"));

/** Newest prices and stock for a cart that is already on the screen. */
export function refreshCart() {
  if (state.cart) void loadCart();
}

/** The customer has seen which quantities were lowered, and that a coupon was taken off. */
export function forgetNotices() {
  if (state.reduced.size > 0 || state.couponRemoved) set({ reduced: new Set(), couponRemoved: null });
}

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

export function openCart(missing: readonly string[] = []) {
  clearNotice();
  set({ drawerOpen: true, missing });
  void loadCart();
}

export function closeCart() {
  if (state.drawerOpen) set({ drawerOpen: false, reduced: new Set(), missing: [] });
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
