import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Confirmation } from "@/components/order/Confirmation";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.order.metaTitle, robots: { index: false } };

/** The order number is in the address, so there is nothing to show before the request. */
export const instant = false;

/** Order confirmation, step 3 of the checkout (PDF 06). */
export default async function ConfirmationPage({ params }: { params: Promise<{ orderNo: string }> }) {
  const { orderNo } = await params;
  if (!/^AR-\d{1,10}$/.test(orderNo)) notFound();
  return (
    <div className="md:bg-white">
      <div className="page-container pt-5 pb-10 md:pt-[34px] md:pb-12">
        <div className="mx-auto max-w-[852px]">
          <Confirmation key={orderNo} orderNo={orderNo} />
        </div>
      </div>
    </div>
  );
}
