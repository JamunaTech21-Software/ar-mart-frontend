"use client";

import { refreshShop } from "@/lib/actions/refresh-shop";

/**
 * After staff changed something the shop shows. The change is saved already: if this fails, the shop shows it
 * when its copy runs out.
 */
export const showInShop = () => void refreshShop().catch(() => undefined);
