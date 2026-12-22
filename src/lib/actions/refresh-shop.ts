"use server";

import { updateTag } from "next/cache";
import { cookies } from "next/headers";
import { api } from "@/lib/api";
import { HOME_TAG } from "@/lib/data/home";
import { PRODUCTS_TAG } from "@/lib/data/product";
import { SHELL_TAGS } from "@/lib/data/shell";

const ADMIN_COOKIE = "am_admin_access";

/**
 * After staff changed categories, products or the home page content: the shop drops its saved copy, so visitors see the change at
 * once and not only after an hour. Anybody can call a server action, so the staff login is checked first.
 * Never throws: the change itself is saved already, and the copy runs out by itself.
 */
export async function refreshShop(): Promise<void> {
  try {
    const cookie = (await cookies()).get(ADMIN_COOKIE);
    if (!cookie) return;
    await api.get("/admin/me", { headers: { Cookie: `${cookie.name}=${cookie.value}` }, cache: "no-store" });
  } catch {
    return;
  }
  for (const tag of [SHELL_TAGS.categories, SHELL_TAGS.storeInfo, HOME_TAG, PRODUCTS_TAG]) updateTag(tag);
}
