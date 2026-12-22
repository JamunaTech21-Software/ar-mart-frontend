"use client";

import { useCallback, useEffect, useState } from "react";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, isApiError } from "@/lib/api";
import type { AdminCourier } from "@/lib/api/admin-types";
import { formatTaka } from "@/lib/format";

const e = en.admin.courier.errors;
/** The same rule as the server: from the parcel label. */
const CODE = /^[A-Za-z0-9][A-Za-z0-9_/-]*$/;

let cached: AdminCourier[] | null = null;

/** The courier partners (GET /admin/couriers); asked once per visit. */
export function useCouriers() {
  const [couriers, setCouriers] = useState<AdminCourier[] | null>(cached);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const { data } = await api.get<AdminCourier[]>("/admin/couriers");
      cached = data;
      setCouriers(data);
    } catch (err) {
      setError(adminErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    // The state changes only after the answer.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!cached) void load();
  }, [load]);

  return { couriers, error, retry: load };
}

/** What is wrong with a typed tracking code; null = fine. */
export function codeError(code: string): string | null {
  const c = code.trim();
  if (c === "") return e.codeMissing;
  if (c.length < 3) return e.codeShort;
  if (c.length > 40) return e.codeLong;
  return CODE.test(c) ? null : e.codeChars;
}

/** The COD amount in Taka, at most `max` (the order's `codDue`). */
export function readCod(text: string, max: number): { value: number; error: null } | { value: null; error: string } {
  const s = text.trim().replace(/,/g, "");
  if (s === "") return { value: null, error: e.codMissing };
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return { value: null, error: e.codWrong };
  const value = Number(s);
  if (value > max) return { value: null, error: e.codTooHigh(formatTaka(max)) };
  return { value, error: null };
}

/** A 409 of one order: its reason and the message to show. */
export function conflictOf(err: unknown): { reason: string; message: string } | null {
  if (!isApiError(err) || err.status !== 409) return null;
  const reason = (err.details as { reason?: unknown } | undefined)?.reason;
  return { reason: typeof reason === "string" ? reason : "", message: err.message };
}

/**
 * Moves on to the first of `selectors` found in the same form when a barcode scanner (or a person) presses Enter,
 * instead of sending the form.
 */
export function enterGoesTo(...selectors: string[]) {
  return (ev: React.KeyboardEvent<HTMLInputElement>) => {
    if (ev.key !== "Enter" || ev.nativeEvent.isComposing) return;
    ev.preventDefault();
    const form = ev.currentTarget.form;
    for (const selector of selectors) {
      const next = form?.querySelector<HTMLElement>(selector);
      if (next) return next.focus();
    }
  };
}
