import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { AdminOrderPage } from "@/lib/api/admin-types";
import { formatTaka } from "@/lib/format";
import { AdminCard } from "../AdminCard";
import { initials } from "./OrderRows";

const t = en.admin.order.customer;

/** Who ordered (PDF 14). "Profile" lists the orders of this phone number until the customer pages exist. */
export function CustomerCard({ page }: { page: AdminOrderPage }) {
  const { order, customer } = page;
  const { address } = order;
  return (
    <AdminCard
      title={t.title}
      action={
        <Link
          href={`${routes.adminOrders}?q=${encodeURIComponent(order.phone)}`}
          aria-label={t.profileOf(order.name)}
          className="relative inline-flex items-center gap-0.5 text-14 font-medium text-primary before:absolute before:-inset-3 hover:underline"
        >
          {t.profile}
          <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
        </Link>
      }
    >
      <div className="px-4 pt-5 pb-5 md:px-5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex size-[38px] shrink-0 items-center justify-center rounded-pill bg-green-100 text-13 font-bold text-green-800"
          >
            {initials(order.name)}
          </span>
          <span className="min-w-0 break-words">
            <span className="block text-15 leading-5 font-semibold text-ink">{order.name}</span>
            <span className="block text-13 leading-5 text-muted">{t.history(customer.orderCount, formatTaka(customer.spent))}</span>
          </span>
        </div>
        <dl className="mt-4 grid grid-cols-[minmax(80px,auto)_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-14 md:grid-cols-[150px_minmax(0,1fr)] xl:grid-cols-[150px_minmax(0,1fr)]">
          <dt className="text-muted">{t.phone}</dt>
          <dd className="font-medium break-words text-ink">
            <a href={`tel:+88${order.phone}`} className="hover:text-primary">
              {en.common.phonePrefix} {order.phone}
            </a>
          </dd>
          <dt className="text-muted">{t.email}</dt>
          <dd className="break-words text-ink">{order.email ?? "—"}</dd>
          <dt className="text-muted">{t.address}</dt>
          <dd className="break-words text-ink">
            {address.addressLine},
            <br />
            {address.thana.nameEn}, {address.district.nameEn}
          </dd>
          <dt className="text-muted">{t.zone}</dt>
          <dd className="text-ink">{order.zone.nameEn}</dd>
        </dl>
      </div>
    </AdminCard>
  );
}

/** What the customer wrote at checkout (PDF 14). */
export function CustomerNote({ note }: { note: string | null }) {
  return (
    <AdminCard title={t.note}>
      <p className="px-4 py-5 text-15 break-words whitespace-pre-line text-ink md:px-5">
        {note ? `“${note}”` : <span className="text-14 text-muted">{t.noNote}</span>}
      </p>
    </AdminCard>
  );
}
