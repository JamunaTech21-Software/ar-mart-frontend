"use client";

import { useSyncExternalStore } from "react";
import { adminSessionEnded } from "@/lib/admin-session";
import { api, isApiError } from "@/lib/api";
import type { AdminCounts } from "@/lib/api/admin-types";

/*
 * Numbers on the admin menu and the bell (AM-88). Asked once a minute while the tab is visible, and at once
 * when somebody comes back to the tab. Without an answer the last numbers stay.
 */

const EVERY_MS = 60_000;
const NONE: AdminCounts = { pendingOrders: 0, unreadNotifications: 0 };

let counts = NONE;
let loadedAt = 0;
/** Goes up with every change, so an answer that was on its way meanwhile does not bring back old numbers. */
let version = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

export function setAdminCounts(next: AdminCounts) {
  counts = next;
  version++;
  listeners.forEach((listener) => listener());
}

export async function loadAdminCounts() {
  loadedAt = Date.now();
  const before = version;
  try {
    const { data } = await api.get<AdminCounts>("/admin/counts");
    if (version === before) setAdminCounts(data);
  } catch (err) {
    if (isApiError(err) && err.isUnauthorized) adminSessionEnded();
  }
}

function loadIfDue() {
  // A little earlier than a minute, so a timer that fires early does not skip a round.
  if (document.visibilityState === "visible" && Date.now() - loadedAt > EVERY_MS - 1000) void loadAdminCounts();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    loadIfDue();
    timer = setInterval(loadIfDue, EVERY_MS);
    document.addEventListener("visibilitychange", loadIfDue);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", loadIfDue);
  };
}

export function useAdminCounts(): AdminCounts {
  return useSyncExternalStore(
    subscribe,
    () => counts,
    () => NONE,
  );
}
