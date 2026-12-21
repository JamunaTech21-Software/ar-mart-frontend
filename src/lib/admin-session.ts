"use client";

import { useSyncExternalStore } from "react";
import { routes } from "@/config/store";
import { api, isApiError, userMessage } from "@/lib/api";
import type { AdminMe } from "@/lib/api/admin-types";

/*
 * Which staff member is signed in (AM-86). Kept apart from lib/session.ts: the same browser can be signed in
 * to the shop and to the admin panel. The cookies are HttpOnly and SameSite=Strict, so the server does not
 * see them when somebody follows a link from an email. Only the browser can ask, with GET /admin/me.
 */

export type AdminSession =
  | { status: "loading" | "guest" | "error"; admin: null }
  | { status: "staff"; admin: AdminMe };

const LOADING: AdminSession = { status: "loading", admin: null };

let session: AdminSession = LOADING;
let started = false;
const listeners = new Set<() => void>();

function set(next: AdminSession) {
  session = next;
  listeners.forEach((listener) => listener());
}

export async function loadAdminSession() {
  try {
    const { data } = await api.get<AdminMe>("/admin/me");
    set({ status: "staff", admin: data });
  } catch (err) {
    set({ status: isApiError(err) && err.isUnauthorized ? "guest" : "error", admin: null });
  }
}

/** The login ended while a page was open: AdminGuard leads to the sign-in page. */
export function adminSessionEnded() {
  set({ status: "guest", admin: null });
}

/** Text for a failed admin call. If the login has ended, the sign-in page opens as well. */
export function adminErrorMessage(err: unknown): string {
  if (isApiError(err) && err.isUnauthorized) adminSessionEnded();
  return userMessage(err);
}

export async function adminSignOut() {
  await api.post("/admin/auth/logout");
  window.location.replace(routes.adminLogin);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    void loadAdminSession();
    // "Back" can show a page as it was before signing out.
    window.addEventListener("pageshow", (e) => {
      if (!e.persisted) return;
      set(LOADING);
      void loadAdminSession();
    });
  }
  return () => void listeners.delete(listener);
}

/** The current staff member. "error": the API could not be reached, so nobody knows. */
export function useAdminSession(): AdminSession {
  return useSyncExternalStore(
    subscribe,
    () => session,
    () => LOADING,
  );
}
