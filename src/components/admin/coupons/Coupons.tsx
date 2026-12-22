"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pencil, Zap } from "lucide-react";
import { Alert, Button, Pagination, SegmentedControl, StatusPill, type OrderStatus } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, ClientErrorCode, isApiError } from "@/lib/api";
import type { AdminCoupon, AdminFlashSale, AdminOfferRow, AdminOffersMeta, AdminOfferStatus, AdminOfferTab } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/format";
import { showSuccess } from "@/lib/notice";
import { changeQuery, pageHref } from "@/lib/url-query";
import { AdminCard } from "../AdminCard";
import { CouponForm } from "./CouponForm";
import { FlashSaleForm } from "./FlashSaleForm";
import { discountText, validText } from "./offer-format";

const t = en.admin.coupons;
const TABS: AdminOfferTab[] = ["all", "active", "scheduled", "expired"];

/** Active green, Scheduled blue, Expired grey (PDF 19). */
const pills: Record<AdminOfferStatus, OrderStatus> = {
  ACTIVE: "confirmed",
  SCHEDULED: "shipped",
  EXPIRED: "returned",
  USED_UP: "returned",
  OFF: "returned",
};

type Loaded = { key: string; rows: AdminOfferRow[]; meta: AdminOffersMeta };
/** What the side form shows. id null: a new one. */
type Editing = { kind: "coupon" | "flash"; id: number | null };
type Detail = { key: string; data: AdminCoupon | AdminFlashSale | null; failed: string | null };

/** Coupons & offers (PDF 19, AM-132). Tab and page are in the address; the form is on the right. */
export function Coupons() {
  const pathname = usePathname();
  const params = useSearchParams();
  const tabParam = params.get("tab") as AdminOfferTab | null;
  const tab: AdminOfferTab = tabParam && TABS.includes(tabParam) ? tabParam : "all";
  const page = Math.max(1, Math.trunc(Number(params.get("page"))) || 1);
  const key = JSON.stringify({ tab, page });

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState<{ key: string; message: string } | null>(null);
  const [editing, setEditing] = useState<Editing>({ kind: "coupon", id: null });
  const [detail, setDetail] = useState<Detail | null>(null);
  /** A new form each time, so nothing typed before is left in it. */
  const [formRound, setFormRound] = useState(0);
  const request = useRef<AbortController | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    request.current?.abort();
    const mine = new AbortController();
    request.current = mine;
    try {
      const { data, meta } = await api.get<AdminOfferRow[], AdminOffersMeta>("/admin/coupons", {
        query: JSON.parse(key) as Record<string, string | number>,
        signal: mine.signal,
      });
      if (mine.signal.aborted || !meta) return;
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

  const editKey = editing.id === null ? null : `${editing.kind}-${editing.id}-${formRound}`;
  useEffect(() => {
    if (editing.id === null || !editKey) return;
    let current = true;
    const path = editing.kind === "coupon" ? `/admin/coupons/${editing.id}` : `/admin/flash-sales/${editing.id}`;
    api.get<AdminCoupon | AdminFlashSale>(path).then(
      ({ data }) => current && setDetail({ key: editKey, data, failed: null }),
      (err: unknown) => current && setDetail({ key: editKey, data: null, failed: adminErrorMessage(err) }),
    );
    return () => {
      current = false;
    };
  }, [editing, editKey]);

  function open(next: Editing) {
    setEditing(next);
    setFormRound((n) => n + 1);
    // Below 1280px the form is under the list.
    requestAnimationFrame(() => {
      const card = formRef.current;
      if (!card) return;
      if (card.getBoundingClientRect().top > window.innerHeight * 0.6 || card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  }

  function saved(message: string) {
    showSuccess(message);
    open({ kind: "coupon", id: null });
    void load();
  }

  const meta = loaded?.meta;
  const rows = loaded?.rows ?? [];
  const error = failed?.key === key ? failed.message : null;
  const waiting = !error && loaded?.key !== key;
  const current = detail?.key === editKey ? detail : null;
  const toNew = () => open({ kind: "coupon", id: null });

  const formTitle =
    editing.kind === "coupon"
      ? editing.id === null
        ? t.form.newCoupon
        : t.form.editCoupon((current?.data as AdminCoupon | null)?.code ?? "")
      : editing.id === null
        ? t.form.newFlash
        : t.form.editFlash((current?.data as AdminFlashSale | null)?.titleEn ?? "");

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 xl:mb-[27px]">
        <div>
          <h1 className="font-sans text-24 font-bold text-ink md:text-30">{t.title}</h1>
          <p className="mt-0.5 text-14 text-muted md:text-16">{t.subtitle}</p>
        </div>
        {/* Not drawn in the PDF: the way to the flash sale form. */}
        <Button variant="outline" size="sm" iconStart={<Zap size={16} strokeWidth={2} aria-hidden="true" />} onClick={() => open({ kind: "flash", id: null })}>
          {t.newFlashSale}
        </Button>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_404px] xl:gap-6">
        <section aria-label={t.title} className="min-w-0 overflow-hidden rounded-card border border-border bg-white">
          <div className="overflow-x-auto px-4 py-4 [scrollbar-width:thin] md:px-5">
            <SegmentedControl
              label={t.tabsLabel}
              value={tab}
              onValueChange={(next) => changeQuery({ tab: next === "all" ? null : next, page: null })}
              segments={TABS.map((id) => ({ id, label: t.tabs[id] }))}
            />
          </div>
          {error ? (
            <div className="border-t border-border p-4">
              <Alert tone="error">{error}</Alert>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
                {en.account.tryAgain}
              </Button>
            </div>
          ) : meta ? (
            <div aria-busy={waiting} className={cn("transition-opacity", waiting && "opacity-60")}>
              {rows.length > 0 ? (
                <>
                  <OfferRows rows={rows} editing={editing} onEdit={(row) => open({ kind: row.kind === "COUPON" ? "coupon" : "flash", id: row.id })} />
                  {meta.totalPages > 1 ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
                      <p role="status" className="text-13 text-muted">
                        {t.showing((meta.page - 1) * meta.limit + 1, (meta.page - 1) * meta.limit + rows.length, meta.total)}
                      </p>
                      <Pagination compact page={meta.page} totalPages={meta.totalPages} hrefFor={(n) => pageHref(pathname, params.toString(), n)} />
                    </div>
                  ) : null}
                </>
              ) : (
                <p role="status" className="border-t border-border px-4 py-14 text-center text-15 text-muted">
                  {tab === "all" ? t.empty : t.emptyTab}
                </p>
              )}
            </div>
          ) : (
            <p role="status" className="border-t border-border px-5 py-16 text-center text-15 text-muted">
              {en.home.loading}
            </p>
          )}
        </section>

        <div ref={formRef} className="scroll-mt-20">
          <AdminCard
            title={formTitle}
            action={
              editing.kind !== "coupon" || editing.id !== null ? (
                <Button variant="text" size="sm" onClick={toNew}>
                  {t.form.startNew}
                </Button>
              ) : undefined
            }
          >
            {editing.id !== null && !current ? (
              <p role="status" className="px-5 py-10 text-center text-15 text-muted">
                {t.form.loading}
              </p>
            ) : current?.failed ? (
              <div className="p-5">
                <Alert tone="error">{current.failed}</Alert>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => open(editing)}>
                  {en.account.tryAgain}
                </Button>
              </div>
            ) : editing.kind === "coupon" ? (
              <CouponForm
                key={`c-${formRound}`}
                coupon={(current?.data as AdminCoupon | undefined) ?? null}
                onSaved={(c, created) => saved(created ? t.form.created(c.code) : t.form.saved(c.code))}
                onCancel={editing.id === null ? undefined : toNew}
              />
            ) : (
              <FlashSaleForm
                key={`f-${formRound}`}
                sale={(current?.data as AdminFlashSale | undefined) ?? null}
                onSaved={(_, created) => saved(created ? t.flash.created : t.flash.saved)}
                onCancel={toNew}
              />
            )}
          </AdminCard>
        </div>
      </div>
    </>
  );
}

/** The code on a dashed tag (PDF 19). */
function CodeChip({ code, flash }: { code: string; flash: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center rounded-sm border-[1.5px] border-dashed border-orange bg-status-pending-bg px-2.5 py-1 font-display text-14 font-bold tracking-[0.04em] break-all text-rust-700 md:text-15",
        flash && "gap-1",
      )}
    >
      {flash ? <Zap size={13} strokeWidth={2.25} aria-hidden="true" className="shrink-0" /> : null}
      {code}
    </span>
  );
}

const columns = "md:grid md:items-center md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(64px,0.75fr)_minmax(60px,0.65fr)_minmax(0,0.85fr)_minmax(96px,0.95fr)_56px]";

function OfferRows({ rows, editing, onEdit }: { rows: AdminOfferRow[]; editing: Editing; onEdit: (row: AdminOfferRow) => void }) {
  const c = t.columns;
  const head = "text-12 font-semibold tracking-[0.06em] text-muted uppercase";
  return (
    <div role="table" aria-label={t.title}>
      <div role="rowgroup" className="max-md:sr-only">
        <div role="row" className={cn(columns, "min-h-[64px] gap-x-3 border-y border-border bg-sand px-4 py-2 md:px-5", head)}>
          <span role="columnheader">{c.code}</span>
          <span role="columnheader">{c.discount}</span>
          <span role="columnheader">{c.minOrder}</span>
          <span role="columnheader">{c.used}</span>
          <span role="columnheader">{c.valid}</span>
          <span role="columnheader">{c.status}</span>
          <span role="columnheader">
            <span className="sr-only">{c.edit}</span>
          </span>
        </div>
      </div>
      <div role="rowgroup">
        {rows.map((o) => {
          const flash = o.kind === "FLASH_SALE";
          const chosen = editing.id === o.id && (editing.kind === "flash") === flash;
          const used = `${o.used.toLocaleString("en-US")} / ${o.limit === null ? "∞" : o.limit.toLocaleString("en-US")}`;
          const min = o.minOrder ? formatTaka(o.minOrder) : "—";
          const valid = validText(o.startsAt, o.endsAt);
          return (
            <div
              role="row"
              key={`${o.kind}-${o.id}`}
              className={cn(
                columns,
                "grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 border-b border-border px-4 py-3.5 last:border-b-0 md:min-h-[90px] md:px-5 md:py-3",
                chosen ? "bg-green-50" : "bg-white",
              )}
            >
              <div role="cell" className="min-w-0">
                <CodeChip code={o.code} flash={flash} />
              </div>
              <div role="cell" className="col-span-full row-start-2 text-15 text-ink md:col-auto md:row-auto">
                {discountText(o)}
              </div>
              <div role="cell" className="col-span-full row-start-3 text-14 text-ink md:col-auto md:row-auto md:text-15">
                <span className="text-muted md:hidden">{t.minOrderLabel}: </span>
                {min}
                {/* Phones: used and valid on the same line; screen readers have their own cells. */}
                <span aria-hidden="true" className="text-muted md:hidden">
                  {" "}
                  · {t.usedLabel}: <span className="text-ink">{used}</span> · <span className="text-ink">{valid}</span>
                </span>
              </div>
              <div role="cell" className="text-15 text-ink max-md:sr-only">
                {used}
              </div>
              <div role="cell" className="text-15 text-muted max-md:sr-only">
                {valid}
              </div>
              <div role="cell" className="col-start-2 row-start-1 justify-self-end md:col-auto md:row-auto md:justify-self-start">
                <StatusPill status={pills[o.status]} label={t.statuses[o.status]} />
              </div>
              <div role="cell" className="col-start-2 row-start-2 row-span-2 self-end justify-self-end md:col-auto md:row-auto md:self-center">
                <button
                  type="button"
                  aria-label={t.editOf(o.code)}
                  aria-pressed={chosen}
                  onClick={() => onEdit(o)}
                  className="relative inline-flex size-[38px] items-center justify-center rounded-md border border-border bg-white text-ink before:absolute before:-inset-[3px] hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Pencil size={15} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
