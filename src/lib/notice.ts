"use client";

import { useSyncExternalStore } from "react";

/*
 * One short message over the page, after an action that has no place of its own for it (hearts, add to cart,
 * removing a line, saving an address …). Success uses the dark toast of PDF 32, problems its alerts.
 */

export type NoticeAction = { label: string; href: string };
export type Notice = {
  id: number;
  kind: "success" | "error" | "warning" | "addedToCart";
  message: string;
  action?: NoticeAction;
};

const FLASH_KEY = "ar-mart-notice";

let notice: Notice | null = null;
let nextId = 1;
const listeners = new Set<() => void>();

function set(next: Notice | null) {
  notice = next;
  listeners.forEach((listener) => listener());
}

const show =
  (kind: Notice["kind"]) =>
  (message: string, action?: NoticeAction) =>
    set({ id: nextId++, kind, message, action });
export const showSuccess = show("success");
export const showError = show("error");
export const showWarning = show("warning");
export const showAddedToCart = show("addedToCart");
export const clearNotice = () => set(null);

/** A success message for the next page, when the page is about to load anew (sign in, sign out). */
export function flashSuccess(message: string) {
  try {
    sessionStorage.setItem(FLASH_KEY, message);
  } catch {
    // Private mode without storage: the new page simply shows no message.
  }
}

/** Shows a message left by the page before, once. */
export function showFlash() {
  try {
    const message = sessionStorage.getItem(FLASH_KEY);
    if (message === null) return;
    sessionStorage.removeItem(FLASH_KEY);
    showSuccess(message);
  } catch {
    // No storage: nothing was left.
  }
}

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
