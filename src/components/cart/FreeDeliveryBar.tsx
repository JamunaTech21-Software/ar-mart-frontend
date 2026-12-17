import { Truck } from "lucide-react";
import { Alert } from "@/components/ui";
import { en } from "@/i18n/en";
import type { CartSummary } from "@/lib/api/cart-types";
import { formatTaka } from "@/lib/format";

/** "৳360 more for free delivery!" with a progress bar (PDF 31, 04). Hidden when the shop has no free delivery. */
export function FreeDeliveryBar({ freeDelivery }: { freeDelivery: CartSummary["freeDelivery"] }) {
  if (!freeDelivery) return null;
  return (
    <div>
      <Alert tone="success" icon={<Truck size={16} strokeWidth={2} aria-hidden="true" />}>
        {freeDelivery.reached ? (
          en.cart.freeDeliveryReached
        ) : (
          <>
            <strong className="font-display font-bold">{formatTaka(freeDelivery.remaining)}</strong>{" "}
            {en.cart.moreForFreeDelivery}
          </>
        )}
      </Alert>
      <div aria-hidden="true" className="mt-1 h-2 overflow-hidden rounded-pill bg-sand">
        <div
          className="h-full rounded-pill bg-lime transition-[width] motion-reduce:transition-none"
          style={{ width: `${Math.min(100, Math.max(0, freeDelivery.progressPercent))}%` }}
        />
      </div>
    </div>
  );
}
