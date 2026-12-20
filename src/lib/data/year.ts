import { cacheLife } from "next/cache";

/** Copyright year, cached so the pages can still be prerendered (cacheComponents). */
export async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
