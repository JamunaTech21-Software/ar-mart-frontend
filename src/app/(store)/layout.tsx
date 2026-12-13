import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { getCategories, getStoreInfo } from "@/lib/data/shell";

/**
 * Storefront shell: header, page content, footer, and the bottom tab bar on phones
 * and tablets. Categories and store info come from the API through cached loaders
 * (rendered on the server, refreshed in the background). Cart / wishlist counts are
 * 0 until those features are built.
 */
export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const [categories, storeInfo] = await Promise.all([getCategories(), getStoreInfo()]);

  return (
    <>
      <StoreHeader categories={categories} storeInfo={storeInfo} />
      <main className="min-h-[50dvh]">{children}</main>
      <StoreFooter storeInfo={storeInfo} />
      {/* Space so the fixed tab bar never covers the footer on small screens. */}
      <div aria-hidden="true" className="h-tabbar lg:hidden" />
      <MobileTabBar />
    </>
  );
}
