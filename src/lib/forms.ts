import { isApiError } from "@/lib/api";

/** Messages per field from a VALIDATION_ERROR answer: details is a list of { path, message }. */
export function fieldErrors(err: unknown): Record<string, string> {
  if (!isApiError(err) || !Array.isArray(err.details)) return {};
  const found: Record<string, string> = {};
  for (const issue of err.details as { path?: unknown; message?: unknown }[]) {
    if (typeof issue?.path === "string" && typeof issue.message === "string") found[issue.path] ??= issue.message;
  }
  return found;
}

/** Brings the first wrong field (or a button that opens one) into view once its message is on the page. */
export function focusFirstError(form: HTMLFormElement) {
  requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"], [data-error]')?.focus());
}
