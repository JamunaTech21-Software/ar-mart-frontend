import type { Metadata } from "next";
import { CheckoutPage } from "@/components/checkout/CheckoutPage";
import { Alert, CheckoutSteps } from "@/components/ui";
import { en } from "@/i18n/en";
import { getCheckoutOptions } from "@/lib/data/checkout";

export const metadata: Metadata = { title: en.checkout.title };

/** Checkout (PDF 05). Zones and payment methods are the same for everyone; the rest loads in the browser. */
export default async function Page() {
  const options = await getCheckoutOptions();
  return (
    <div className="md:bg-white">
      <div className="page-container pt-5 pb-10 md:pt-[34px] md:pb-14">
        <h1 className="sr-only">{en.checkout.title}</h1>
        <CheckoutSteps current={1} className="mb-5 md:mb-7" />
        {options ? <CheckoutPage options={options} /> : <Alert tone="error">{en.checkout.unavailable}</Alert>}
      </div>
    </div>
  );
}
