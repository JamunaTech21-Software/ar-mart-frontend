import { publicAdminPages, routes } from "@/config/store";
import { en } from "@/i18n/en";
import { api, isApiError } from "@/lib/api";
import type { AdminChallenge, AdminLoginAnswer, AdminMe } from "@/lib/api/admin-types";
import { authErrorMessage, nextPath } from "@/lib/auth";

/* Staff sign-in (AM-83): email and password, then a code by SMS if the server wants one (AM-123). Separate from the customer login. */

export const startAdminSignIn = (body: { email: string; password: string; remember: boolean }) =>
  api.post<AdminLoginAnswer>("/admin/auth/login", body);

export const verifyAdminCode = (body: { challengeId: string; code: string }) =>
  api.post<AdminMe>("/admin/auth/verify", body);

export const resendAdminCode = (challengeId: string) =>
  api.post<AdminChallenge>("/admin/auth/resend", { challengeId });

/** Longer than for customers: staff can see every order (AM-85). */
export const MIN_STAFF_PASSWORD_LENGTH = 10;

/** The same answer for every email address, so it does not reveal who is staff. */
export const requestAdminPasswordLink = (email: string) =>
  api.post<{ message: string }>("/admin/auth/forgot-password", { email });

/** With the link for a forgotten password, or the first one of new staff. Signs out everywhere. */
export const setAdminPassword = (body: { token: string; password: string }) =>
  api.post<{ message: string }>("/admin/auth/set-password", body);

/** Text for a failed staff sign-in call. */
export function adminAuthErrorMessage(err: unknown): string {
  return isApiError(err) && err.code === "ACCOUNT_BLOCKED" ? en.admin.login.deactivated : authErrorMessage(err);
}

/** Where to go after signing in: `?next=`, but only to an admin page that needs the login. */
export function adminNextPath(search: string, origin: string): string {
  const next = nextPath(search, origin);
  const path = new URL(next, origin).pathname;
  const isAdminPage = path === routes.admin || path.startsWith(`${routes.admin}/`);
  return isAdminPage && !publicAdminPages.includes(path) ? next : routes.admin;
}
