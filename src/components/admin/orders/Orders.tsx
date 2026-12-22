"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Filter, Plus } from "lucide-react";
import { Alert, Button, Checkbox, CountBadge, Pagination, SegmentedControl, Select, TextInput } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, ClientErrorCode, isApiError } from "@/lib/api";
import type { AdminOrderRow, AdminOrdersMeta } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { changeQuery, pageHref } from "@/lib/url-query";
import { ListSearch } from "../ListSearch";
import { isFiltered, moreCount, NO_FILTERS, PAYMENT_STATUSES, PAYMENTS, PERIODS, readFilters, TABS, toQuery, type OrderFilters } from "./order-filters";
import { OrderRows } from "./OrderRows";

const t = en.admin.orders;
/** Tabs with their number in PDF 13; the others are drawn without. */
const COUNTED = new Set(["all", "pending", "confirmed", "shipped"]);

type Loaded = { key: string; rows: AdminOrderRow[]; meta: AdminOrdersMeta };

/** Orders page (PDF 13, AM-111). Tab, filters and page are in the address. */
export function Orders() {
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = readFilters(new URLSearchParams(params.toString()));
  const key = JSON.stringify(toQuery(filters));

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState<{ key: string; message: string } | null>(null);
  const [moreOpen, setMoreOpen] = useState(() => moreCount(filters) > 0);
  const request = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    request.current?.abort();
    const mine = new AbortController();
    request.current = mine;
    try {
      const { data, meta } = await api.get<AdminOrderRow[], AdminOrdersMeta>("/admin/orders", {
        query: JSON.parse(key) as Record<string, string | number>,
        signal: mine.signal,
      });
      if (mine.signal.aborted || !meta) return;
      // A page that does not exist (any more): the last one.
      if (data.length === 0 && meta.total > 0) return changeQuery({ page: meta.totalPages > 1 ? meta.totalPages : null }, { replace: true });
      setLoaded({ key, rows: data, meta });
      setFailed(null);
    } catch (err) {
      if (mine.signal.aborted || (isApiError(err) && err.code === ClientErrorCode.ABORTED)) return;
      setFailed({ key, message: adminErrorMessage(err) });
    }
  }, [key]);

  useEffect(() => {
    // The state changes only after the answer.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    return () => request.current?.abort();
  }, [load]);

  const meta = loaded?.meta;
  const rows = loaded?.rows ?? [];
  const error = failed?.key === key ? failed.message : null;
  const waiting = !error && loaded?.key !== key;
  const filtered = isFiltered(filters);
  const setFilter = (changes: Record<string, string | null>) => changeQuery({ ...changes, page: null });

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-sans text-24 font-bold text-ink">{t.title}</h1>
          <p className="mt-0.5 text-14 text-muted">{t.subtitle}</p>
        </div>
        {/* The page comes with AM-120. */}
        <Button size="sm" disabled title={en.admin.comingSoon.title} iconStart={<Plus size={16} strokeWidth={2} aria-hidden="true" />}>
          {t.manual}
        </Button>
      </div>

      <dl className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4 xl:gap-[25px]">
        {(["newToday", "awaitingConfirmation", "toShip", "cancelled7Days"] as const).map((name) => (
          <div key={name} className="flex flex-col rounded-card border border-border bg-white px-4 py-3.5 md:px-[19px] md:pt-[22px] md:pb-4">
            <dt className="text-14 text-muted md:text-15">{t.cards[name]}</dt>
            <dd className="mt-1 font-display text-24 leading-tight font-bold text-ink md:text-30">
              {meta ? meta.summary[name].toLocaleString("en-US") : "–"}
            </dd>
          </div>
        ))}
      </dl>

      <section aria-label={t.title} className="overflow-hidden rounded-card border border-border bg-white">
        <div className="overflow-x-auto border-b border-border px-4 py-3.5 [scrollbar-width:thin]">
          <SegmentedControl
            label={t.tabsLabel}
            value={filters.tab}
            onValueChange={(tab) => changeQuery({ tab: tab === "all" ? null : tab, page: null })}
            segments={TABS.map((id) => ({
              id,
              label: meta && COUNTED.has(id) ? `${t.tabs[id]} ${meta.tabs[id].toLocaleString("en-US")}` : t.tabs[id],
            }))}
            className="max-md:flex"
          />
        </div>

        <Filters filters={filters} zones={meta?.zones ?? []} moreOpen={moreOpen} onMore={() => setMoreOpen(!moreOpen)} onChange={setFilter} />
        {moreOpen ? <MoreFilters filters={filters} onChange={setFilter} /> : null}

        {error ? (
          <div className="border-t border-border p-4">
            <Alert tone="error">{error}</Alert>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <Button variant="outline" size="sm" onClick={() => void load()}>
                {en.account.tryAgain}
              </Button>
              {filtered ? <ClearFilters /> : null}
            </div>
          </div>
        ) : meta ? (
          <div aria-busy={waiting} className={cn("transition-opacity", waiting && "opacity-60")}>
            {rows.length > 0 ? (
              <>
                <OrderRows rows={rows} />
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <p role="status" className="text-13 text-muted">
                    {t.showing((meta.page - 1) * meta.limit + 1, (meta.page - 1) * meta.limit + rows.length, meta.total)}
                  </p>
                  <Pagination compact page={meta.page} totalPages={meta.totalPages} hrefFor={(n) => pageHref(pathname, params.toString(), n)} />
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-3 border-t border-border px-4 py-14 text-center">
                <p role="status" className="text-15 text-muted">
                  {filtered ? t.noMatch : filters.tab === "all" ? t.empty : t.emptyTab}
                </p>
                {filtered ? <ClearFilters /> : null}
              </div>
            )}
          </div>
        ) : (
          <p role="status" className="border-t border-border px-5 py-16 text-center text-15 text-muted">
            {en.home.loading}
          </p>
        )}
      </section>
    </>
  );
}

type FiltersProps = {
  filters: OrderFilters;
  zones: AdminOrdersMeta["zones"];
  moreOpen: boolean;
  onMore: () => void;
  onChange: (changes: Record<string, string | null>) => void;
};

function Filters({ filters: f, zones, moreOpen, onMore, onChange }: FiltersProps) {
  const more = moreCount(f);
  const ownDays = Boolean(f.from || f.to);
  return (
    <div className="grid grid-cols-2 items-center gap-2.5 px-4 py-3.5 md:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_170px_160px_160px_auto_auto]">
      <ListSearch label={t.search} value={f.q} onSearch={(q) => changeQuery({ q, page: null }, { replace: true })} className="col-span-full md:col-span-3 xl:col-span-1" />
      <Select
        compact
        aria-label={t.period}
        value={ownDays ? "own" : f.period}
        onChange={(e) => onChange({ period: e.target.value === "all" ? null : e.target.value, from: null, to: null })}
        className="max-md:col-span-full"
      >
        {PERIODS.map((p) => (
          <option key={p} value={p}>
            {t.periods[p]}
          </option>
        ))}
        {ownDays ? <option value="own">{t.ownDays}</option> : null}
      </Select>
      <Select compact aria-label={t.payment} value={f.payment} onChange={(e) => onChange({ payment: e.target.value })}>
        <option value="">{t.allPayments}</option>
        {PAYMENTS.map((p) => (
          <option key={p} value={p}>
            {t.methods[p]}
          </option>
        ))}
      </Select>
      <Select compact aria-label={t.zone} value={f.zone} onChange={(e) => onChange({ zone: e.target.value })}>
        <option value="">{t.allZones}</option>
        {zones.map((z) => (
          <option key={z.id} value={String(z.id)}>
            {z.nameEn}
          </option>
        ))}
        {/* The address can name a zone before the list of zones has arrived. */}
        {f.zone && !zones.some((z) => String(z.id) === f.zone) ? <option value={f.zone}>{en.home.loading}</option> : null}
      </Select>
      <div className="col-span-full flex flex-wrap items-center justify-between gap-2.5 md:justify-end xl:col-span-2 xl:flex-nowrap">
        <button
          type="button"
          aria-expanded={moreOpen}
          aria-controls="more-filters"
          onClick={onMore}
          className="relative inline-flex h-[38px] items-center gap-2 px-2 text-15 font-semibold text-ink hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          <Filter size={17} strokeWidth={2} aria-hidden="true" />
          {t.more}
          {more > 0 ? <CountBadge count={more} /> : null}
        </button>
        {/* The file comes with AM-112. */}
        <Button variant="outline" size="sm" disabled title={en.admin.comingSoon.title} iconStart={<Download size={16} strokeWidth={2} aria-hidden="true" />}>
          {t.export}
        </Button>
      </div>
    </div>
  );
}

/** Not drawn in the PDF: payment status, own days and unpaid card orders, from the UI kit. */
function MoreFilters({ filters: f, onChange }: { filters: OrderFilters; onChange: FiltersProps["onChange"] }) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  return (
    <div id="more-filters" className="grid gap-3 border-t border-border bg-cream px-4 py-3.5 md:grid-cols-[repeat(3,minmax(0,1fr))_auto] md:items-end xl:grid-cols-[200px_170px_170px_auto]">
      <Select compact label={t.paymentStatus} value={f.paymentStatus} onChange={(e) => onChange({ paymentStatus: e.target.value })}>
        <option value="">{t.anyPaymentStatus}</option>
        {PAYMENT_STATUSES.map((s) => (
          <option key={s} value={s}>
            {t.paymentStatuses[s]}
          </option>
        ))}
      </Select>
      <TextInput
        compact
        type="date"
        label={t.from}
        max={f.to || today}
        value={f.from}
        onChange={(e) => onChange({ from: e.target.value, period: null })}
      />
      <TextInput
        compact
        type="date"
        label={t.to}
        min={f.from || undefined}
        max={today}
        value={f.to}
        onChange={(e) => onChange({ to: e.target.value, period: null })}
      />
      <Checkbox
        checked={f.unpaidCards}
        onChange={(e) => onChange({ unpaidCards: e.target.checked ? "true" : null })}
        label={t.unpaidCards}
        className="md:col-span-full md:h-[38px] xl:col-span-1"
      />
      {f.unpaidCards ? <p className="text-13 text-muted md:col-span-full">{t.unpaidCardsHint}</p> : null}
    </div>
  );
}

function ClearFilters() {
  return (
    <Button variant="outline" size="sm" onClick={() => changeQuery(NO_FILTERS)}>
      {t.clearFilters}
    </Button>
  );
}
