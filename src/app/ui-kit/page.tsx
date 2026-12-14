import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { en } from "@/i18n/en";
import { getCategories } from "@/lib/data/shell";
import { toCategoryTile } from "@/lib/category";
import { CategoryTile } from "@/components/catalog/CategoryTile";
import { UiKitPreview } from "./UiKitPreview";

/** Dev-only visual check of the UI kit against PDF 22–33. Not served in production. */
export const metadata: Metadata = { title: en.uiKit.title, robots: { index: false, follow: false } };

export default async function UiKitPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const categories = await getCategories();
  const tiles = (categories ?? []).flatMap((c) => [c, ...c.children]).map(toCategoryTile);

  return (
    <>
      <UiKitPreview />
      <section className="page-container pb-10">
        <div className="rounded-card bg-white p-5 shadow-card md:p-8">
          <h2 className="mb-5 text-18 font-semibold text-ink">28 · Category tile (live data)</h2>
          <ul className="grid grid-cols-2 gap-tile-gap sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {tiles.map((t) => (
              <li key={t.href}>
                <CategoryTile {...t} />
              </li>
            ))}
          </ul>
          <ul className="mt-8 flex gap-3 overflow-x-auto pb-2">
            {tiles.map((t) => (
              <li key={t.href}>
                <CategoryTile {...t} variant="round" />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
