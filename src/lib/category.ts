import { routes } from "@/config/store";
import type { Category } from "@/lib/api/shell-types";
import type { CategoryTileData } from "@/components/catalog/CategoryTile";

/** Maps an API category to CategoryTile data (English name, category link). Safe on server and client. */
export function toCategoryTile(c: Category): CategoryTileData {
  return {
    name: c.nameEn,
    href: routes.category(c.slug),
    imageUrl: c.imageUrl,
    icon: c.icon,
    productCount: c.productCount,
  };
}
