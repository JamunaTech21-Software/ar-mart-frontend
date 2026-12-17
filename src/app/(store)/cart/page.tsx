import type { Metadata } from "next";
import { CartPage } from "@/components/cart/CartPage";
import { CheckoutSteps } from "@/components/ui";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.cart.metaTitle };

/** Cart (PDF 04). The page is the same for everyone; the browser fills in the visitor's cart. */
export default function Page() {
  return (
    <div className="md:bg-white">
      <div className="page-container pt-5 pb-10 md:pt-[34px] md:pb-14">
        <CheckoutSteps current={0} className="mb-5 md:mb-7" />
        <CartPage />
      </div>
    </div>
  );
}
