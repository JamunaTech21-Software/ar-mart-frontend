"use client";

import { useEffect, useState } from "react";
import { Clock, Package, Tag } from "lucide-react";
import { en } from "@/i18n/en";
import { api } from "@/lib/api";
import type { OrderStats as Stats } from "@/lib/api/order-types";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/format";

const t = en.account.orders.stats;

/** Total orders, ongoing orders and total saved (PDF 09). Without an answer the cards show a dash. */
export function OrderStats() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let current = true;
    api
      .get<Stats>("/me/orders/stats")
      .then(({ data }) => current && setStats(data))
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, []);

  const cards = [
    { label: t.total, value: stats?.totalOrders, Icon: Package },
    { label: t.ongoing, value: stats?.ongoingOrders, Icon: Clock },
    { label: t.saved, value: stats && formatTaka(stats.totalSaved), Icon: Tag },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-[18px]">
      {cards.map(({ label, value, Icon }, i) => (
        <div
          key={label}
          className={cn(
            "flex min-h-[91px] items-center gap-2.5 rounded-card border border-border bg-white px-3 py-3.5 md:gap-3.5 md:px-[18px]",
            i === 2 && "max-md:col-span-2",
          )}
        >
          <span
            aria-hidden="true"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-green-50 text-primary md:size-[46px]"
          >
            <Icon size={18} strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <dt className="text-14 text-muted">{label}</dt>
            <dd className="font-display text-24 font-bold text-ink">{value ?? "–"}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
