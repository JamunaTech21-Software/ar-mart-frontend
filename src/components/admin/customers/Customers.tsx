"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, MessageCircle } from "lucide-react";
import { Alert, Button, Pagination, Select } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, ClientErrorCode, isApiError } from "@/lib/api";
import type { Place } from "@/lib/api/address-types";
import type { AdminCustomerRow, AdminCustomerSegment, AdminCustomersMeta, AdminCustomerSmsResult } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { downloadFile, todayInDhaka } from "@/lib/download";
import { formatTaka } from "@/lib/format";
import { showSuccess } from "@/lib/notice";
import { changeQuery, pageHref } from "@/lib/url-query";
import { BulkBar } from "../BulkBar";
import { ListSearch } from "../ListSearch";
import { CustomerRows } from "./CustomerRows";
import { CustomerSms, type SmsTarget } from "./CustomerSms";

const t = en.admin.customers;
const SEGMENTS: AdminCustomerSegment[] = ["NEW", "REPEAT", "VIP", "RETURNS"];
const NO_FILTERS = { q: null, district: null, segment: null, page: null };

type Filters = { q: string; district: string; segment: AdminCustomerSegment | ""; page: number };
type Loaded = { key: string; rows: AdminCustomerRow[]; meta: AdminCustomersMeta };
type Notice = { tone: "warning" | "error"; text: string };

/** What the address says. Somebody can type anything into it. */
function readFilters(params: URLSearchParams): Filters {
  const segment = params.get("segment") ?? "";
  return {
    q: params.get("q")?.trim().slice(0, 100) ?? "",
    district: /^\d{1,9}$/.test(params.get("district") ?? "") ? String(params.get("district")) : "",
    segment: (SEGMENTS as string[]).includes(segment) ? (segment as AdminCustomerSegment) : "",
    page: Math.max(1, Math.trunc(Number(params.get("page"))) || 1),
  };
}

/** All 64 districts for the filter, loaded once. */
let districtList: Promise<Place[]> | null = null;
function loadDistricts() {
  districtList ??= api.get<Place[]>("/locations/districts").then(
    ({ data }) => [...data].sort((a, b) => a.nameEn.localeCompare(b.nameEn)),
    (err: unknown) => {
      districtList = null;
      throw err;
    },
  );
  return districtList;
}

/** Customers page (PDF 18, AM-128). Filters and page are in the address. */
export function Customers() {
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = readFilters(new URLSearchParams(params.toString()));
  const filter = { q: filters.q, district: filters.district, segment: filters.segment };
  const key = JSON.stringify(filters);

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState<{ key: string; message: string } | null>(null);
  const [districts, setDistricts] = useState<Place[]>([]);
  const [ticked, setTicked] = useState<{ key: string; phones: ReadonlySet<string> }>({ key: "", phones: new Set() });
  const [notice, setNotice] = useState<Notice | null>(null);
  const [sms, setSms] = useState<SmsTarget | null>(null);
  const [exporting, setExporting] = useState(false);
  const request = useRef<AbortController | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    request.current?.abort();
    const mine = new AbortController();
    request.current = mine;
    try {
      const { data, meta } = await api.get<AdminCustomerRow[], AdminCustomersMeta>("/admin/customers", {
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

  useEffect(() => {
    let current = true;
    // Without the list the filter still works from the address; only the names are missing.
    loadDistricts().then((list) => current && setDistricts(list), () => undefined);
    return () => {
      current = false;
    };
  }, []);

  useEffect(() => {
    if (notice) noticeRef.current?.scrollIntoView({ block: "nearest" });
  }, [notice]);

  const meta = loaded?.meta;
  const rows = loaded?.rows ?? [];
  const error = failed?.key === key ? failed.message : null;
  const waiting = !error && loaded?.key !== key;
  const filtered = Boolean(filter.q || filter.district || filter.segment);
  const selected = ticked.key === key ? ticked.phones : new Set<string>();
  const setFilter = (changes: Record<string, string | null>) => {
    setNotice(null);
    changeQuery({ ...changes, page: null });
  };

  function select(phones: string[], on: boolean) {
    const next = new Set(selected);
    for (const phone of phones) {
      if (on) next.add(phone);
      else next.delete(phone);
    }
    setTicked({ key, phones: next });
  }

  function openSms() {
    setNotice(null);
    if (selected.size > 0) return setSms({ kind: "ticked", phones: [...selected] });
    setSms({
      kind: "filter",
      filter: { q: filter.q || undefined, district: Number(filter.district) || undefined, segment: filter.segment || undefined },
      total: meta?.total ?? 0,
      filtered,
    });
  }

  function onSent(result: AdminCustomerSmsResult) {
    setSms(null);
    setTicked({ key, phones: new Set() });
    if (result.failed > 0 || result.skipped > 0) {
      setNotice({ tone: "warning", text: t.sms.partly(result.sent, result.failed, result.skipped) });
    } else showSuccess(t.sms.done(result.sent));
  }

  async function exportCsv() {
    if (exporting) return;
    setExporting(true);
    setNotice(null);
    try {
      await downloadFile("/admin/customers/export", `ar-mart-customers-${todayInDhaka()}.csv`, filter);
    } catch (err) {
      setNotice({ tone: "error", text: adminErrorMessage(err) });
    } finally {
      setExporting(false);
    }
  }

  const kpis = meta?.kpis;
  const cards = [
    ["totalCustomers", kpis?.totalCustomers.toLocaleString("en-US")],
    ["newThisMonth", kpis?.newThisMonth.toLocaleString("en-US")],
    ["repeatRate", kpis && `${kpis.repeatRate}%`],
    ["averageOrderValue", kpis && formatTaka(Math.round(kpis.averageOrderValue))],
  ] as const;

  return (
    <>
      <h1 className="mb-5 font-sans text-24 font-bold text-ink md:text-30">{t.title}</h1>

      <dl className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4 xl:mb-[29px] xl:gap-[25px]">
        {cards.map(([name, value]) => (
          <div key={name} className="flex flex-col rounded-card border border-border bg-white px-4 py-3.5 md:px-[19px] md:pt-[22px] md:pb-4">
            <dt className="text-14 text-muted md:text-15">{t.cards[name]}</dt>
            <dd className="mt-1 font-display text-24 leading-tight font-bold text-ink md:text-30">{value ?? "–"}</dd>
          </div>
        ))}
      </dl>

      <section aria-label={t.title} className="overflow-hidden rounded-card border border-border bg-white">
        <div className="grid grid-cols-2 items-center gap-2.5 px-4 py-3.5 md:grid-cols-[minmax(0,1fr)_170px_170px] xl:grid-cols-[minmax(0,330px)_170px_170px_minmax(0,1fr)] xl:px-4 xl:py-4">
          <ListSearch
            label={t.search}
            value={filter.q}
            onSearch={(q) => changeQuery({ q, page: null }, { replace: true })}
            className="col-span-full md:col-span-1"
          />
          <Select compact aria-label={t.district} value={filter.district} onChange={(e) => setFilter({ district: e.target.value })}>
            <option value="">{t.allDistricts}</option>
            {districts.map((d) => (
              <option key={d.id} value={String(d.id)}>
                {d.nameEn}
              </option>
            ))}
            {/* The address can name a district before the list has arrived. */}
            {filter.district && !districts.some((d) => String(d.id) === filter.district) ? (
              <option value={filter.district}>{en.home.loading}</option>
            ) : null}
          </Select>
          <Select compact aria-label={t.segment} value={filter.segment} onChange={(e) => setFilter({ segment: e.target.value })}>
            <option value="">{t.allSegments}</option>
            {SEGMENTS.map((s) => (
              <option key={s} value={s}>
                {t.segments[s]}
              </option>
            ))}
          </Select>
          <div className="col-span-full flex flex-wrap justify-end gap-2.5 xl:col-span-1">
            <Button
              variant="outline"
              size="sm"
              disabled={!meta || meta.total === 0}
              onClick={openSms}
              iconStart={<MessageCircle size={16} strokeWidth={2} aria-hidden="true" />}
            >
              {t.sendSms}
            </Button>
            {/* The list as it is filtered now, every page of it. */}
            <Button
              variant="outline"
              size="sm"
              aria-busy={exporting}
              disabled={!meta || meta.total === 0}
              onClick={() => void exportCsv()}
              iconStart={<Download size={16} strokeWidth={2} aria-hidden="true" />}
            >
              {exporting ? t.exporting : t.export}
            </Button>
          </div>
        </div>

        {selected.size > 0 ? (
          <BulkBar count={selected.size}>
            <Button size="sm" iconStart={<MessageCircle size={16} strokeWidth={2} aria-hidden="true" />} onClick={openSms}>
              {t.sendSms}
            </Button>
          </BulkBar>
        ) : null}

        {notice && !error ? (
          <div ref={noticeRef} className="scroll-mt-20 border-t border-border p-4">
            <Alert tone={notice.tone}>{notice.text}</Alert>
          </div>
        ) : null}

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
                <CustomerRows rows={rows} selected={selected} onSelect={select} />
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-[23px] md:py-4">
                  <p role="status" className="text-13 text-muted md:text-15">
                    {t.showing((meta.page - 1) * meta.limit + 1, (meta.page - 1) * meta.limit + rows.length, meta.total)}
                  </p>
                  <Pagination compact page={meta.page} totalPages={meta.totalPages} hrefFor={(n) => pageHref(pathname, params.toString(), n)} />
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-3 border-t border-border px-4 py-14 text-center">
                <p role="status" className="text-15 text-muted">
                  {filtered ? t.noMatch : t.empty}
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

      {sms ? <CustomerSms target={sms} onClose={() => setSms(null)} onSent={onSent} /> : null}
    </>
  );
}

function ClearFilters() {
  return (
    <Button variant="outline" size="sm" onClick={() => changeQuery(NO_FILTERS)}>
      {t.clearFilters}
    </Button>
  );
}
