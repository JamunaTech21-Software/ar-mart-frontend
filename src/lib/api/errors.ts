import { en } from "@/i18n/en";

/**
 * Client-side error codes, used when the failure never produced an API error body.
 * Server codes (e.g. VALIDATION_ERROR, NOT_FOUND) pass through unchanged.
 */
export const ClientErrorCode = {
  NETWORK: "NETWORK_ERROR",
  TIMEOUT: "TIMEOUT",
  ABORTED: "ABORTED",
  INVALID_RESPONSE: "INVALID_RESPONSE",
  HTTP: "HTTP_ERROR",
} as const;

export class ApiError extends Error {
  readonly code: string;
  /** HTTP status, or 0 when no response arrived (network error, timeout, abort). */
  readonly status: number;
  readonly details?: unknown;

  constructor(code: string, message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }

  get isNetwork() {
    return this.status === 0;
  }
  get isUnauthorized() {
    return this.status === 401;
  }
  get isNotFound() {
    return this.status === 404;
  }
  get isValidation() {
    return this.status === 400 || this.status === 422;
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

/**
 * A message that is safe to show to the user.
 * 4xx messages come from the API's own validation and are meant for people;
 * 5xx and client-side failures get a generic message from en.ts.
 */
export function userMessage(err: unknown): string {
  if (!isApiError(err)) return en.errors.server;
  switch (err.code) {
    case ClientErrorCode.NETWORK:
      return en.errors.network;
    case ClientErrorCode.TIMEOUT:
      return en.errors.timeout;
  }
  if (err.status === 401) return en.errors.unauthorized;
  if (err.status === 404) return en.errors.notFound; // backend 404 text is technical ("Route GET /x not found")
  if (err.status === 429) return en.errors.rateLimited;
  if (err.status >= 400 && err.status < 500 && err.code !== ClientErrorCode.HTTP && err.message) {
    return err.message;
  }
  return en.errors.server;
}
