import Link from "next/link";
import { Eye } from "lucide-react";
import { Checkbox, StatusPill, type OrderStatus } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { AdminCustomerRow, AdminCustomerSegment } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { formatShortDay, formatTaka } from "@/lib/format";
import { initials } from "../orders/OrderRows";

const t = en.admin.customers;

/**
 * Columns as measured in PDF 18, with the tick column of PDF 13 in front. Between 768 and 1279px the
 * phone and district go under the name and the last order under the total. Phones show a block per customer.
 */
const columns =
  "md:grid md:items-center md:grid-cols-[44px_minmax(0,1.6fr)_64px_minmax(104px,0.8fr)_minmax(128px,0.9fr)_62px] " +
  "xl:grid-cols-[50px_minmax(0,1.45fr)_minmax(150px,1fr)_minmax(96px,0.8fr)_76px_minmax(104px,0.75fr)_minmax(104px,0.75fr)_minmax(140px,0.9fr)_78px]";

/** Repeat and VIP green, New blue, Returned twice red (PDF 18). */
const segmentPills: Record<AdminCustomerSegment, OrderStatus> = {
  NEW: "shipped",
  REPEAT: "confirmed",
  VIP: "delivered",
  RETURNS: "cancelled",
};

export function SegmentPill({ segment }: { segment: AdminCustomerSegment }) {
  return <StatusPill status={segmentPills[segment]} label={t.segments[segment]} />;
}

export const phoneText = (phone: string) => `+88 ${phone}`;

type CustomerRowsProps = {
  rows: AdminCustomerRow[];
  selected: ReadonlySet<string>;
  onSelect: (phones: string[], on: boolean) => void;
};

export function CustomerRows({ rows, selected, onSelect }: CustomerRowsProps) {
  const phones = rows.map((c) => c.phone);
  const some = phones.some((p) => selected.has(p));
  const all = phones.length > 0 && phones.every((p) => selected.has(p));
  const head = "text-12 font-semibold tracking-[0.06em] whitespace-nowrap text-muted uppercase";
  const wideOnly = "max-md:sr-only md:max-xl:hidden";
  return (
    <div role="table" aria-label={t.title}>
      <div role="rowgroup">
        <div role="row" className={cn(columns, "flex h-[46px] items-center border-y border-border bg-sand", head)}>
          <span role="columnheader" className="flex pl-4 md:pl-[19px]">
            <Checkbox
              compact
              checked={all}
              indeterminate={some && !all}
              onChange={(e) => onSelect(phones, e.target.checked)}
              // Phones have no column titles, so the text is visible there.
              label={<span className="text-14 font-medium tracking-normal text-ink normal-case md:sr-only">{t.selectPage}</span>}
            />
          </span>
          <span role="columnheader" className="max-md:sr-only">{t.columns.customer}</span>
          <span role="columnheader" className={wideOnly}>{t.columns.phone}</span>
          <span role="columnheader" className={wideOnly}>{t.columns.district}</span>
          <span role="columnheader" className="text-right max-md:sr-only">
            {t.columns.orders}
          </span>
          <span role="columnheader" className="text-right max-md:sr-only">
            {t.columns.spent}
          </span>
          <span role="columnheader" className={cn(wideOnly, "pl-6")}>{t.columns.lastOrder}</span>
          <span role="columnheader" className="max-md:sr-only md:pl-6 xl:pl-0">{t.columns.segment}</span>
          <span role="columnheader" className="max-md:sr-only">
            <span className="sr-only">{t.columns.open}</span>
          </span>
        </div>
      </div>
      <div role="rowgroup">
        {rows.map((c) => (
          <Row key={c.phone} customer={c} selected={selected.has(c.phone)} onSelect={onSelect} />
        ))}
      </div>
    </div>
  );
}

function Row({ customer: c, selected, onSelect }: { customer: AdminCustomerRow; selected: boolean; onSelect: CustomerRowsProps["onSelect"] }) {
  const last = formatShortDay(c.lastOrderAt);
  return (
    <div
      role="row"
      aria-selected={selected}
      className={cn(
        columns,
        "relative grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 border-b border-border px-4 py-3.5 md:min-h-[80px] md:gap-x-0 md:p-0",
        selected ? "bg-green-50" : "bg-white",
      )}
    >
      <div role="cell" className="col-start-1 row-start-1 flex self-center md:col-auto md:row-auto md:pl-[19px]">
        <Checkbox
          compact
          checked={selected}
          onChange={(e) => onSelect([c.phone], e.target.checked)}
          label={<span className="sr-only">{t.select(c.name)}</span>}
          className="relative before:absolute before:-inset-3"
        />
      </div>
      <div role="cell" className="col-start-2 row-start-1 flex min-w-0 items-center gap-3 md:col-auto md:row-auto md:pr-3">
        <span
          aria-hidden="true"
          className="inline-flex size-[38px] shrink-0 items-center justify-center rounded-pill bg-green-100 text-13 font-bold text-green-800 md:size-[44px] md:text-14"
        >
          {initials(c.name)}
        </span>
        <span className="min-w-0 break-words">
          <span className="block text-15 leading-5 font-semibold text-ink md:text-16">{c.name}</span>
          {/* Phones and middle widths have no phone and district columns. */}
          <span className="block text-13 leading-5 text-muted xl:hidden">
            {phoneText(c.phone)} · {c.district.nameEn}
          </span>
          {c.blocked ? <StatusPill status="returned" label={t.blocked} className="mt-1" /> : null}
        </span>
      </div>
      <div role="cell" className="text-15 whitespace-nowrap text-ink max-xl:sr-only">
        {phoneText(c.phone)}
      </div>
      <div role="cell" className="min-w-0 text-15 break-words text-ink max-xl:sr-only">
        {c.district.nameEn}
      </div>
      <div role="cell" className="col-start-2 row-start-2 mt-2 text-14 text-ink md:col-auto md:row-auto md:mt-0 md:text-right md:font-display md:text-16 md:font-semibold">
        <span className="md:hidden">{t.orderCount(c.orders)}</span>
        <span className="max-md:hidden">{c.orders}</span>
      </div>
      <div
        role="cell"
        className="col-start-3 row-start-2 mt-2 text-right font-display text-15 font-semibold text-ink md:col-auto md:row-auto md:mt-0 md:text-16"
      >
        {formatTaka(c.totalSpent)}
        <span aria-hidden="true" className="block font-sans text-13 font-normal text-muted max-md:hidden xl:hidden">
          {last}
        </span>
      </div>
      <div role="cell" className="col-start-2 row-start-3 mt-1 text-13 text-muted md:col-auto md:row-auto md:mt-0 md:pl-6 md:text-15 md:text-muted md:max-xl:sr-only">
        <span className="md:hidden">{t.lastOrderOn(last)}</span>
        <span className="max-md:hidden">{last}</span>
      </div>
      <div role="cell" className="col-start-3 row-start-1 self-start md:col-auto md:row-auto md:self-center md:pl-6 xl:pl-0">
        <SegmentPill segment={c.segment} />
      </div>
      <div role="cell" className="col-start-3 row-start-3 mt-1 flex justify-end md:col-auto md:row-auto md:mt-0 md:pr-[19px]">
        <Link
          href={routes.adminCustomer(c.phone)}
          aria-label={t.view(c.name)}
          className="relative inline-flex size-[38px] items-center justify-center rounded-md border border-border bg-white text-ink before:absolute before:-inset-[3px] hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Eye size={17} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
