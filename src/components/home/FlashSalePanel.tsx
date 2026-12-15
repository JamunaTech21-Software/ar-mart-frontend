import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Zap } from "lucide-react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { productRow } from "@/components/catalog/product-grid";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { FlashSale } from "@/lib/api/home-types";
import { cn } from "@/lib/cn";
import { Countdown, CountdownBoxes } from "./Countdown";

/** Flash sale (PDF 01): orange bar with the countdown, then a row of cards with "sold" bars. */
export function FlashSalePanel({ flashSale }: { flashSale: FlashSale }) {
  return (
    <div className="overflow-hidden rounded-card border border-border bg-white">
      <div className="grid min-h-11 grid-cols-[1fr_auto] items-center gap-x-4 bg-orange px-4 py-2 text-ink md:min-h-[60px] md:grid-cols-[1fr_auto_1fr] md:px-[22px]">
        <h2 className="flex items-center gap-2.5 text-16 font-bold md:text-20">
          <Zap size={20} strokeWidth={2} aria-hidden="true" />
          {flashSale.titleEn ?? en.shell.flashSale}
        </h2>
        <p className="flex items-center gap-1.5">
          <span className="text-15 font-medium max-md:hidden">{en.home.endsIn}</span>
          <Suspense fallback={<CountdownBoxes values={["--", "--", "--"]} />}>
            <TimeLeft endsAt={flashSale.endsAt} />
          </Suspense>
        </p>
        <Link href={routes.offers} className="justify-self-end text-15 font-semibold hover:underline max-md:hidden">
          {en.home.viewAll} <span aria-hidden="true">›</span>
        </Link>
      </div>
      <ul className={cn(productRow, "p-3 md:p-[18px]")}>
        {flashSale.items.slice(0, 4).map(({ product, ...sale }) => (
          <li key={product.variant.id}>
            <ProductCard product={product} flashSale={sale} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The rest of the page is cached, so the time left is worked out per request instead. */
async function msUntil(isoDate: string): Promise<number> {
  await connection();
  return Math.max(0, Date.parse(isoDate) - Date.now());
}

async function TimeLeft({ endsAt }: { endsAt: string }) {
  return <Countdown remainingMs={await msUntil(endsAt)} />;
}
