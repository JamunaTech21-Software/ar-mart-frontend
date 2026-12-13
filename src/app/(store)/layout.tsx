import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { MobileTabBar } from "@/components/layout/MobileTabBar";

/**
 * Storefront shell (P0-FE-05): header, page content, footer, and the bottom tab bar
 * on phones and tablets. Counts are static (zero) until cart / wishlist are wired up.
 */
export default function StoreLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <StoreHeader />
      <main className="min-h-[50dvh]">{children}</main>
      <StoreFooter />
      {/* Space so the fixed tab bar never covers the footer on small screens. */}
      <div aria-hidden="true" className="h-tabbar lg:hidden" />
      <MobileTabBar />
    </>
  );
}
