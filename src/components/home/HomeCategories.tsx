import { CategoryTile } from "@/components/catalog/CategoryTile";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { HomeCategoryTile } from "@/lib/api/home-types";
import { SectionHeader } from "./SectionHeader";

/** "Shop by category": six tiles per row (PDF 01); a sideways-scrolling row of discs on phones (PDF 10). */
export function HomeCategories({ tiles }: { tiles: HomeCategoryTile[] }) {
  const items = tiles.map((tile) => ({
    name: tile.nameEn,
    href: tile.linkUrl,
    imageUrl: tile.imageUrl,
    icon: tile.icon,
    productCount: tile.productCount ?? undefined,
  }));
  return (
    <>
      <SectionHeader
        title={en.home.categories}
        mobileTitle={en.home.categoriesShort}
        href={routes.search}
        linkLabel={en.home.allCategories}
        mobileLinkLabel={en.home.viewAll}
      />
      <ul className="grid gap-tile-gap max-md:hidden md:grid-cols-4 lg:grid-cols-6">
        {items.map((tile) => (
          <li key={tile.href}>
            <CategoryTile {...tile} />
          </li>
        ))}
      </ul>
      <ul className="flex gap-3 overflow-x-auto [scrollbar-width:none] md:hidden">
        {items.map((tile) => (
          <li key={tile.href}>
            <CategoryTile {...tile} variant="round" />
          </li>
        ))}
      </ul>
    </>
  );
}
