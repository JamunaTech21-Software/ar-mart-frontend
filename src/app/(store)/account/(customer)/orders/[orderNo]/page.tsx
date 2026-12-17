import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderDetails } from "@/components/account/OrderDetails";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.order.detailsTitle };
/** AccountGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

export default async function OrderPage({ params }: { params: Promise<{ orderNo: string }> }) {
  const { orderNo } = await params;
  if (!/^AR-\d{1,10}$/.test(orderNo)) notFound();
  return <OrderDetails key={orderNo} orderNo={orderNo} />;
}
