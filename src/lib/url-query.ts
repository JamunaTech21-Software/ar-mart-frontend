"use client";

type Changes = Record<string, string | number | null>;

/** The current address with other values; null or "" removes one. */
function withQuery(search: string, changes: Changes): string {
  const params = new URLSearchParams(search);
  for (const [name, value] of Object.entries(changes)) {
    if (value === null || value === "") params.delete(name);
    else params.set(name, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

/**
 * Filters in the address, so "Back", a reload and a sent link keep them. useSearchParams follows by itself,
 * and no page is asked from the server. `replace`: no new step for "Back", for example while typing.
 */
export function changeQuery(changes: Changes, { replace = false } = {}) {
  const { pathname, search } = window.location;
  const url = pathname + withQuery(search, changes);
  if (url === pathname + search) return;
  if (replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
}

/** Link to another page of the same list. Page 1 has no number. */
export const pageHref = (pathname: string, search: string, page: number) =>
  pathname + withQuery(search, { page: page > 1 ? page : null });
