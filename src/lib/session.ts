"use client";

import { useSyncExternalStore } from "react";
import { routes } from "@/config/store";
import { api, isApiError } from "@/lib/api";
import type { Customer } from "@/lib/api/auth-types";
import { en } from "@/i18n/en";
import { flashSuccess } from "@/lib/notice";

/*
 * Who is signed in (AM-51). The login cookies are HttpOnly, so the browser has to ask GET /me; the API
 * client renews an expired login by itself. Store pages stay cached for everyone, and the header and the
 * account pages fill in the customer afterwards. Signing in and out load a new page, which starts this
 * again and drops everything Next.js remembered for the previous visitor.
 */

export type Session =
  | { status: "loading" | "guest" | "error"; customer: null }
  | { status: "customer"; customer: Customer };

const LOADING: Session = { status: "loading", customer: null };

let session: Session = LOADING;
let started = false;
const listeners = new Set<() => void>();

function set(next: Session) {
  session = next;
  listeners.forEach((listener) => listener());
}

export async function loadSession() {
  try {
    const { data } = await api.get<Customer>("/me");
    set({ status: "customer", customer: data });
  } catch (err) {
    set({ status: isApiError(err) && err.isUnauthorized ? "guest" : "error", customer: null });
  }
}

/** After the customer changed their own details, so the header and the menu follow. */
export function updateCustomer(customer: Customer) {
  set({ status: "customer", customer });
}

export async function signOut() {
  await api.post("/auth/logout");
  flashSuccess(en.notices.signedOut);
  window.location.replace(routes.home);
}

export const getSession = () => session;

export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    void loadSession();
    // "Back" can show a page as it was before signing in or out.
    window.addEventListener("pageshow", (e) => {
      if (!e.persisted) return;
      set(LOADING);
      void loadSession();
    });
  }
  return () => void listeners.delete(listener);
}

/** The current visitor. "error": the API could not be reached, so nobody knows. */
export function useSession(): Session {
  return useSyncExternalStore(
    subscribeSession,
    () => session,
    () => LOADING,
  );
}
