import { CartDrawer } from "@/components/cart/CartDrawer";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { NoticeBar } from "@/components/layout/NoticeBar";
import { getCategories, getStoreInfo } from "@/lib/data/shell";

/**
 * Storefront shell: header, page content, footer, and the bottom tab bar on phones
 * and tablets. Categories and store info come from the API through cached loaders
 * (rendered on the server, refreshed in the background); the browser adds the
 * customer, the wishlist and the cart.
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
      <NoticeBar />
      <CartDrawer />
    </>
  );
}
