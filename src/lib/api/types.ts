/**
 * Response envelope used by every backend endpoint (plan.md §5.2):
 *   { success: true,  data, meta? }
 *   { success: false, error: { code, message, details? } }
 */

/** Pagination meta returned with list endpoints (`?page=&limit=`). */
export type PageMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ApiSuccess<T, M = PageMeta> = {
  success: true;
  data: T;
  meta?: M;
};

export type ApiErrorBody = {
  code: string;
  message: string;
  details?: unknown;
};

export type ApiFailure = {
  success: false;
  error: ApiErrorBody;
};

export type ApiEnvelope<T, M = PageMeta> = ApiSuccess<T, M> | ApiFailure;

/** What the client returns for a successful call. */
export type ApiResult<T, M = PageMeta> = {
  data: T;
  meta?: M;
};

/** Money as sent by the API: an integer amount with currency BDT (plan.md §5.2). */
export type Currency = "BDT";
