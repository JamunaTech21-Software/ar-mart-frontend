import type { Metadata } from "next";
import { Suspense } from "react";
import { HelpBox } from "@/components/order/HelpBox";
import { TrackOrder, TrackOrderFromAddress } from "@/components/order/TrackOrder";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: en.track.title,
  description: en.track.text,
  path: routes.trackOrder,
});

/** Track order (PDF 07): open to everyone who knows the order number and its phone number. */
export default function TrackOrderPage() {
  const help = <HelpBox />;
  return (
    <div className="md:bg-white">
      <div className="page-container pt-5 pb-10 md:pt-7 md:pb-12">
        <div className="mx-auto max-w-[952px]">
          <Suspense fallback={<TrackOrder help={help} />}>
            <TrackOrderFromAddress help={help} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
