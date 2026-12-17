import Image from "next/image";
import { en } from "@/i18n/en";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/format";

type ProductLineProps = {
  name: string;
  variant: string;
  quantity: number;
  imageUrl: string | null;
  total: number;
  /** Short remark under the name, e.g. "Pre-order". */
  note?: string | null;
  /** Cannot be ordered: greyed out, without a price. */
  blocked?: boolean;
};

/** One product in a list of ordered products (PDF 05, 06, 07). */
export function ProductLine({ name, variant, quantity, imageUrl, total, note, blocked = false }: ProductLineProps) {
  return (
    <li className="flex items-center gap-3 border-b border-border py-3">
      <div className="relative size-16 shrink-0 overflow-hidden rounded-md border border-border bg-sand">
        {imageUrl ? (
          <Image src={imageUrl} alt="" fill sizes="64px" className={cn("object-cover", blocked && "opacity-65 grayscale-75")} />
        ) : null}
      </div>
      <div className="min-w-0 flex-1 wrap-break-word">
        <p className={cn("text-15 font-semibold", blocked ? "text-muted" : "text-ink")}>{name}</p>
        <p className="text-14 text-muted">{en.checkout.variantTimes(variant, quantity)}</p>
        {note ? <p className={cn("text-13", blocked ? "text-error" : "text-rust")}>{note}</p> : null}
      </div>
      {blocked ? null : <p className="font-display text-15 font-semibold text-ink">{formatTaka(total)}</p>}
    </li>
  );
}
