import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { api, isApiError, userMessage } from "@/lib/api";
import type { OtpSent, SignedIn } from "@/lib/api/auth-types";

/*
 * Sign-in calls (Done comments on AM-41 and AM-42). They run in the browser only and go through the
 * Next.js rewrite, so the login cookies belong to the shop's own domain.
 */

export const OTP_LENGTH = 6;
/** The API allows a new code after this many seconds (customers and staff). */
export const RESEND_WAIT = 60;
export const MIN_PASSWORD_LENGTH = 8;

export const requestOtp = (phone: string) => api.post<OtpSent>("/auth/otp/request", { phone });

/** `name` only when registering. A new number without it gives REGISTRATION_REQUIRED; the code stays valid. */
export const verifyOtp = (body: { phone: string; code: string; name?: string }) =>
  api.post<SignedIn>("/auth/otp/verify", body);

export const signInWithEmail = (body: { email: string; password: string }) => api.post<SignedIn>("/auth/login", body);

export const registerWithEmail = (body: { name: string; email: string; password: string }) =>
  api.post<SignedIn>("/auth/register", body);

export const requestPasswordReset = (email: string) => api.post<{ message: string }>("/auth/password/forgot", { email });

export const resetPassword = (body: { token: string; password: string }) =>
  api.post<{ message: string }>("/auth/password/reset", body);

/** Seconds to wait before asking for another code, from a 429 answer. */
export function retryAfterSeconds(err: unknown): number | null {
  return isApiError(err) && err.status === 429 ? numberDetail(err.details, "retryAfterSeconds") : null;
}

/** Text for a failed sign-in call, written for the customer. */
export function authErrorMessage(err: unknown): string {
  const t = en.auth.errors;
  if (!isApiError(err)) return userMessage(err);
  switch (err.code) {
    case "OTP_INVALID": {
      const left = numberDetail(err.details, "attemptsLeft");
      return left === null ? t.otpInvalid : t.otpInvalidLeft(left);
    }
    case "OTP_EXPIRED":
      return t.otpExpired;
    case "INVALID_CREDENTIALS":
      return t.credentials;
    case "ACCOUNT_BLOCKED":
      return t.blocked;
    case "TOKEN_INVALID":
      return t.linkInvalid;
    case "CONFLICT":
      return t.emailUsed;
    default:
      return userMessage(err);
  }
}

function numberDetail(details: unknown, key: string): number | null {
  const value = typeof details === "object" && details !== null ? (details as Record<string, unknown>)[key] : null;
  return typeof value === "number" ? value : null;
}

/** "+880 1712-345678", "8801712345678" or "01712345678" → "01712345678"; null when not a Bangladeshi mobile number. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[\s\-().+]/g, "").replace(/^880/, "0");
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

/** Where to go after signing in: `?next=`, but only to a page of this site. */
export function nextPath(search: string, origin: string): string {
  const next = new URLSearchParams(search).get("next");
  if (!next?.startsWith("/")) return routes.account;
  // Resolving the address also catches "//other.site" and "/\other.site".
  const url = URL.canParse(next, origin) ? new URL(next, origin) : null;
  return url?.origin === origin ? `${url.pathname}${url.search}${url.hash}` : routes.account;
}
