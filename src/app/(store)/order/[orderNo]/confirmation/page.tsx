import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Check } from "lucide-react";
import { ButtonLink, CheckoutSteps } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";

const t = en.order;

export const metadata: Metadata = { title: t.placedTitle, robots: { index: false } };

/** The order number is in the address, so there is nothing to show before the request. */
export const instant = false;

type Props = { params: Promise<{ orderNo: string }> };

/** "Order placed" after the checkout. A simple page until Phase 4 builds PDF 06 (AM-72). */
export default function ConfirmationPage({ params }: Props) {
  return (
    <div className="md:bg-white">
      <div className="page-container pt-5 pb-10 md:pt-[34px] md:pb-14">
        <CheckoutSteps current={2} className="mb-5 md:mb-7" />
        <section className="flex flex-col items-center gap-3 rounded-card border border-border bg-white px-5 py-10 text-center">
          <span className="inline-flex size-16 items-center justify-center rounded-pill bg-green-100 text-primary">
            <Check size={30} strokeWidth={2.5} aria-hidden="true" />
          </span>
          <h1 className="text-22 font-bold text-ink md:text-28">{t.placedTitle}</h1>
          <Suspense fallback={<p className="text-16 text-muted">{en.home.loading}</p>}>
            <OrderNumber params={params} />
          </Suspense>
          <p className="max-w-[440px] text-15 text-muted">{t.placedText}</p>
          <ButtonLink href={routes.home} className="mt-2">
            {t.continueShopping}
          </ButtonLink>
        </section>
      </div>
    </div>
  );
}

async function OrderNumber({ params }: Props) {
  const { orderNo } = await params;
  if (!/^AR-\d{1,10}$/.test(orderNo)) notFound();
  return (
    <p className="text-16 text-ink">
      {t.number} <strong className="font-display font-bold text-green-800">{orderNo}</strong>
    </p>
  );
}
