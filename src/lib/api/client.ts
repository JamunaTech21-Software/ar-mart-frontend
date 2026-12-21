import { env } from "@/lib/env";
import { fetchWithProgress } from "@/lib/upload-transport";
import { ApiError, ClientErrorCode } from "./errors";
import type { ApiEnvelope, ApiResult, PageMeta } from "./types";

/**
 * The single API client (CLAUDE.md: "API calls go through one API client").
 *
 * - Base URL: NEXT_PUBLIC_API_URL + /api/v1 (plan.md §5.2). The browser uses the shop's own domain
 *   instead; next.config.ts forwards /api/v1 to the API, which keeps the login cookies first-party.
 * - credentials: "include", so the httpOnly auth and guest-cart cookies travel
 *   with browser requests across the Vercel and API domains.
 * - Unwraps { success, data, meta? } and throws ApiError for
 *   { success: false, error } and for network / timeout / non-JSON failures.
 * - In the browser, a 401 triggers one POST /auth/refresh and a single retry
 *   (P2-BE-05). Concurrent 401s share the same refresh call. Admin calls (/admin/...) renew the
 *   staff login instead, which is separate from the customer login (AM-86).
 *
 * Works in server components too. There, cookies are not sent automatically:
 * pass them through `headers` when a server call needs the session.
 * On the server, INTERNAL_API_KEY (a private env var, never NEXT_PUBLIC) is sent as
 * X-Internal-Key so server rendering is not rate-limited per IP (all Vercel traffic
 * shares a few IPs). It is undefined in the browser bundle, so it never leaks.
 */

export const API_BASE_PATH = "/api/v1";
/** The same browser can be signed in to the shop and to the admin panel; each login has its own refresh. */
const REFRESH_PATHS = { store: "/auth/refresh", admin: "/admin/auth/refresh" } as const;
type LoginArea = keyof typeof REFRESH_PATHS;
/** Only staff upload images. */
const areaOf = (path: string): LoginArea => (/^\/(admin|uploads)\//.test(path) ? "admin" : "store");
/** Auth calls that must never trigger a refresh-and-retry. */
const NO_REFRESH_PATHS = [REFRESH_PATHS.store, "/auth/login", "/auth/logout", "/admin/auth/"];
const DEFAULT_TIMEOUT_MS = 15_000;

type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue | readonly QueryValue[]>;

export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Query-string params. undefined / null / "" values are skipped; arrays repeat the key. */
  query?: Query;
  /** Plain objects are sent as JSON; FormData (file uploads) is sent as multipart. */
  body?: unknown;
  headers?: HeadersInit;
  signal?: AbortSignal;
  /** Abort after this many ms (default 15 s). 0 disables the timeout. */
  timeoutMs?: number;
  /** Next.js fetch cache controls for server components. */
  cache?: RequestCache;
  next?: { revalidate?: number | false; tags?: string[] };
  /** The answer is not { success, data } but a page ("text", the invoice) or a file ("blob"). Errors stay JSON. */
  as?: "text" | "blob";
  /** Called with 0 to 100 while a file is being sent. Browser only. */
  onUploadProgress?: (percent: number) => void;
  /** Set false to skip the 401 refresh-and-retry. Default true. */
  retryOnUnauthorized?: boolean;
};

/** Builds the full URL for an API path, e.g. "/products" → http://host/api/v1/products. */
export function apiUrl(path: string, query?: Query): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  const base = typeof window === "undefined" ? env.apiUrl : window.location.origin;
  const url = new URL(`${base}${API_BASE_PATH}${clean}`);
  if (query) {
    for (const [key, raw] of Object.entries(query)) {
      const values = Array.isArray(raw) ? raw : [raw];
      for (const v of values) {
        if (v === undefined || v === null || v === "") continue;
        url.searchParams.append(key, String(v));
      }
    }
  }
  return url.toString();
}

function isBodyInit(body: unknown): body is BodyInit {
  return (
    body instanceof FormData ||
    body instanceof URLSearchParams ||
    body instanceof Blob ||
    body instanceof ArrayBuffer ||
    typeof body === "string"
  );
}

function buildSignal(signal: AbortSignal | undefined, timeoutMs: number): AbortSignal | undefined {
  const signals: AbortSignal[] = [];
  if (signal) signals.push(signal);
  if (timeoutMs > 0) signals.push(AbortSignal.timeout(timeoutMs));
  if (signals.length === 0) return undefined;
  return signals.length === 1 ? signals[0] : AbortSignal.any(signals);
}

async function parseBody(res: Response): Promise<unknown> {
  if (res.status === 204) return { success: true, data: null };
  const text = await res.text();
  if (!text) return res.ok ? { success: true, data: null } : undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function isEnvelope(value: unknown): value is ApiEnvelope<unknown, unknown> {
  return typeof value === "object" && value !== null && "success" in value;
}

async function send<T, M>(path: string, opts: RequestOptions): Promise<ApiResult<T, M>> {
  const { method = "GET", query, body, headers, signal, timeoutMs = DEFAULT_TIMEOUT_MS, cache, next } = opts;

  const h = new Headers(headers);
  h.set("Accept", "application/json");
  if (typeof window === "undefined" && process.env.INTERNAL_API_KEY) {
    h.set("X-Internal-Key", process.env.INTERNAL_API_KEY);
  }
  let payload: BodyInit | undefined;
  if (body !== undefined) {
    if (isBodyInit(body)) {
      payload = body; // the browser sets the multipart boundary for FormData
    } else {
      payload = JSON.stringify(body);
      h.set("Content-Type", "application/json");
    }
  }

  let res: Response;
  try {
    const url = apiUrl(path, query);
    const init = { method, headers: h, body: payload, signal: buildSignal(signal, timeoutMs) };
    res = opts.onUploadProgress
      ? await fetchWithProgress(url, init, opts.onUploadProgress)
      : await fetch(url, { ...init, credentials: "include", cache, next });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new ApiError(ClientErrorCode.TIMEOUT, "Request timed out", 0);
    }
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(ClientErrorCode.ABORTED, "Request aborted", 0);
    }
    throw new ApiError(ClientErrorCode.NETWORK, "Network request failed", 0, err);
  }

  if (opts.as && res.ok) return { data: (await res[opts.as]()) as T, meta: undefined };

  const parsed = await parseBody(res);

  if (!isEnvelope(parsed)) {
    // Proxy error pages, HTML 502s, etc.
    throw new ApiError(
      res.ok ? ClientErrorCode.INVALID_RESPONSE : ClientErrorCode.HTTP,
      `Unexpected response from ${method} ${path} (HTTP ${res.status})`,
      res.status,
    );
  }

  if (!parsed.success || !res.ok) {
    const e = parsed.success ? undefined : parsed.error;
    throw new ApiError(
      e?.code ?? ClientErrorCode.HTTP,
      e?.message ?? `HTTP ${res.status}`,
      res.status,
      e?.details,
    );
  }

  return { data: parsed.data as T, meta: parsed.meta as M | undefined };
}

// ------------------------------------------------------------- token refresh

const refreshing: Record<LoginArea, Promise<boolean> | null> = { store: null, admin: null };

/**
 * One shared refresh call per login; resolves true when the session was renewed, false when it has ended.
 * A network failure is thrown instead: it does not mean that the visitor is signed out.
 */
function refreshSession(area: LoginArea): Promise<boolean> {
  return (refreshing[area] ??= send<unknown, unknown>(REFRESH_PATHS[area], { method: "POST", retryOnUnauthorized: false })
    .then(() => true)
    .catch((err: unknown) => {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) return false;
      throw err;
    })
    .finally(() => {
      refreshing[area] = null;
    }));
}

// -------------------------------------------------------------------- public

export async function request<T, M = PageMeta>(path: string, opts: RequestOptions = {}): Promise<ApiResult<T, M>> {
  try {
    return await send<T, M>(path, opts);
  } catch (err) {
    const canRetry =
      typeof window !== "undefined" &&
      opts.retryOnUnauthorized !== false &&
      err instanceof ApiError &&
      err.status === 401 &&
      !NO_REFRESH_PATHS.some((p) => path.startsWith(p));
    if (!canRetry || !(await refreshSession(areaOf(path)))) throw err;
    return send<T, M>(path, opts);
  }
}

type NoMethod = Omit<RequestOptions, "method" | "body">;

export const api = {
  request,
  get: <T, M = PageMeta>(path: string, opts?: NoMethod) => request<T, M>(path, { ...opts, method: "GET" }),
  post: <T, M = PageMeta>(path: string, body?: unknown, opts?: NoMethod) =>
    request<T, M>(path, { ...opts, method: "POST", body }),
  put: <T, M = PageMeta>(path: string, body?: unknown, opts?: NoMethod) =>
    request<T, M>(path, { ...opts, method: "PUT", body }),
  patch: <T, M = PageMeta>(path: string, body?: unknown, opts?: NoMethod) =>
    request<T, M>(path, { ...opts, method: "PATCH", body }),
  delete: <T, M = PageMeta>(path: string, opts?: NoMethod) => request<T, M>(path, { ...opts, method: "DELETE" }),
};
