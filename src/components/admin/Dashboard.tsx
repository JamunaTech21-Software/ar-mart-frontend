"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, BarChart3, ChevronRight, Clock3, Download, Package, Plus } from "lucide-react";
import { OrderPill } from "@/components/order/OrderCards";
import { Alert, Button, ButtonLink, SegmentedControl, StatusPill } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { adminErrorMessage, useAdminSession } from "@/lib/admin-session";
import { api, ClientErrorCode, isApiError } from "@/lib/api";
import type { AdminDashboard, AdminOrderRow, AdminSalesDay } from "@/lib/api/admin-types";
import type { OrderStatusCode } from "@/lib/api/order-types";
import { cn } from "@/lib/cn";
import { downloadFile } from "@/lib/download";
import { dhakaHour, formatDate, formatShortMoment, formatTaka } from "@/lib/format";
import { showSuccess } from "@/lib/notice";
import { AdminCard } from "./AdminCard";
import { JarIcon } from "./icons";

const t = en.admin.dashboard;
const RANGES = [7, 14, 30] as const;
type Range = (typeof RANGES)[number];
const STATUSES = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

/** PDF 12 says "Shipped" where the shop says "On the way". */
function DashboardPill({ status }: { status: OrderStatusCode }) {
  return status === "SHIPPED" ? <StatusPill status="shipped" /> : <OrderPill status={status} />;
}

function greeting(hour: number): string {
  if (hour >= 5 && hour < 12) return t.greeting.morning;
  return hour >= 12 && hour < 17 ? t.greeting.afternoon : t.greeting.evening;
}

/** A day "2026-12-23" at noon in Bangladesh, so formatting never slips to the day before. */
const noonOf = (day: string) => `${day}T12:00:00+06:00`;

/** Loads one address; `data` stays while a new answer is on its way. */
function useLoad<T>(path: string) {
  const [state, setState] = useState<{ path: string; data: T } | null>(null);
  const [failed, setFailed] = useState<{ path: string; message: string } | null>(null);
  const request = useRef<AbortController | null>(null);
  const load = useCallback(async () => {
    request.current?.abort();
    const mine = new AbortController();
    request.current = mine;
    setFailed(null);
    try {
      const { data } = await api.get<T>(path, { signal: mine.signal });
      if (!mine.signal.aborted) setState({ path, data });
    } catch (err) {
      if (mine.signal.aborted || (isApiError(err) && err.code === ClientErrorCode.ABORTED)) return;
      setFailed({ path, message: adminErrorMessage(err) });
    }
  }, [path]);
  useEffect(() => {
    // The state changes only after the answer.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    return () => request.current?.abort();
  }, [load]);
  return { data: state?.data ?? null, fresh: state?.path === path, error: failed?.path === path ? failed.message : null, load };
}

/** Dashboard (PDF 12, AM-140): cards, daily sales, orders by status, recent orders, top products and low stock. */
export function Dashboard() {
  const { admin } = useAdminSession();
  const [now] = useState(() => new Date());
  const [range, setRange] = useState<Range>(14);
  const [exporting, setExporting] = useState(false);
  const board = useLoad<AdminDashboard>("/admin/dashboard");
  const sales = useLoad<AdminSalesDay[]>(`/admin/dashboard/sales?days=${range}`);
  const orders = useLoad<AdminOrderRow[]>("/admin/orders?limit=6");
  if (!admin) return null;

  const day = board.data?.date;
  async function exportSales() {
    if (exporting) return;
    setExporting(true);
    try {
      await downloadFile("/admin/dashboard/sales/export", t.exportName(range, day ?? now.toISOString().slice(0, 10)), { days: range });
      showSuccess(t.exported);
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 xl:mb-[27px]">
        <div className="min-w-0">
          <h1 className="font-sans text-24 font-bold text-ink md:text-30">{t.hello(greeting(dhakaHour(now)), admin.name)}</h1>
          <p className="mt-0.5 text-14 text-muted md:text-16">{t.today(formatDate(day ? noonOf(day) : now.toISOString()))}</p>
        </div>
        <div className="flex flex-wrap gap-2.5 md:gap-3">
          <Button
            variant="outline"
            size="sm"
            aria-busy={exporting}
            disabled={exporting}
            iconStart={<Download size={16} strokeWidth={2} aria-hidden="true" />}
            onClick={() => void exportSales()}
          >
            {t.export}
          </Button>
          {admin.permissions.includes("products") ? (
            <ButtonLink href={routes.adminProductNew} size="sm" iconStart={<Plus size={16} strokeWidth={2.25} aria-hidden="true" />}>
              {t.addProduct}
            </ButtonLink>
          ) : null}
        </div>
      </div>

      {board.error ? <Failed message={board.error} onRetry={board.load} className="mb-5" /> : null}
      <StatCards board={board.data} />

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:mt-6 xl:gap-6">
        <div className="grid min-w-0 gap-5 xl:gap-6">
          <SalesChart days={sales.data} fresh={sales.fresh} error={sales.error} onRetry={sales.load} range={range} onRange={setRange} />
          <RecentOrders rows={orders.data} error={orders.error} onRetry={orders.load} />
        </div>
        <div className="grid min-w-0 items-start gap-5 md:grid-cols-2 lg:grid-cols-1 xl:gap-6">
          <ByStatus board={board.data} />
          <TopProducts board={board.data} />
          <LowStock board={board.data} />
        </div>
      </div>
    </>
  );
}

function Failed({ message, onRetry, className }: { message: string; onRetry: () => void; className?: string }) {
  return (
    <div className={className}>
      <Alert tone="error">{message}</Alert>
      <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
        {en.account.tryAgain}
      </Button>
    </div>
  );
}

function Waiting({ className }: { className?: string }) {
  return (
    <p role="status" className={cn("py-10 text-center text-15 text-muted", className)}>
      {en.home.loading}
    </p>
  );
}

type Tone = "up" | "down" | "muted";

/** KPI tile of the UI kit (PDF 34): label, tinted icon, big number, a line with an arrow and words. */
function StatCard({ label, icon, tint, value, note, tone }: { label: string; icon: ReactNode; tint: string; value: string; note: string; tone: Tone }) {
  return (
    <div className="min-w-0 rounded-card border border-border bg-white px-4 pt-4 pb-4 md:px-[27px] md:pt-[25px] md:pb-[27px]">
      <div className="flex items-start justify-between gap-2">
        <p className="pt-1 text-14 text-muted md:text-16">{label}</p>
        <span aria-hidden="true" className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-md md:size-[52px]", tint)}>
          {icon}
        </span>
      </div>
      <p className="mt-1 font-display text-24 leading-tight font-bold break-words text-ink md:mt-0 md:text-34">{value}</p>
      <p
        className={cn(
          "mt-1.5 flex items-start gap-1 text-13 leading-5 font-semibold md:mt-2.5 md:text-15",
          tone === "up" ? "text-primary" : tone === "down" ? "text-error" : "text-muted",
        )}
      >
        {tone === "up" ? <ArrowUp size={16} strokeWidth={2.25} aria-label={t.up} className="mt-0.5 shrink-0" /> : null}
        {tone === "down" ? <ArrowDown size={16} strokeWidth={2.25} aria-label={t.down} className="mt-0.5 shrink-0" /> : null}
        {note}
      </p>
    </div>
  );
}

function StatCards({ board }: { board: AdminDashboard | null }) {
  const pct = board?.sales.changePercent;
  const change = board?.orders.change ?? 0;
  const salesNote: [string, Tone] =
    pct === null || pct === undefined
      ? [board ? t.noSalesYesterday : "…", "muted"]
      : pct === 0
        ? [t.sameAsYesterday, "muted"]
        : [t.percentVsYesterday(Math.abs(pct).toLocaleString("en-US", { maximumFractionDigits: 1 })), pct > 0 ? "up" : "down"];
  const ordersNote: [string, Tone] = !board
    ? ["…", "muted"]
    : change === 0
      ? [t.sameAsYesterday, "muted"]
      : [t.countVsYesterday(`${change > 0 ? "+" : "−"}${Math.abs(change).toLocaleString("en-US")}`), change > 0 ? "up" : "down"];
  const icon = { size: 22, strokeWidth: 1.75, "aria-hidden": true } as const;
  return (
    <div aria-busy={!board} className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4 xl:gap-6">
      <StatCard
        label={t.cards.sales}
        icon={<BarChart3 {...icon} />}
        tint="bg-green-50 text-primary"
        value={board ? formatTaka(board.sales.today) : "—"}
        note={salesNote[0]}
        tone={salesNote[1]}
      />
      <StatCard
        label={t.cards.orders}
        icon={<Package {...icon} />}
        tint="bg-info-bg text-info-text"
        value={board ? board.orders.today.toLocaleString("en-US") : "—"}
        note={ordersNote[0]}
        tone={ordersNote[1]}
      />
      <StatCard
        label={t.cards.pending}
        icon={<Clock3 {...icon} />}
        tint="bg-peach-50 text-rust"
        value={board ? board.pendingOrders.toLocaleString("en-US") : "—"}
        note={t.needsConfirmation}
        tone="muted"
      />
      <StatCard
        label={t.cards.lowStock}
        icon={<JarIcon />}
        tint="bg-error-bg text-error"
        value={board ? board.lowStock.items.toLocaleString("en-US") : "—"}
        note={board ? t.belowUnits(board.lowStock.threshold) : "…"}
        tone="muted"
      />
    </div>
  );
}

/** Steps of the y axis from the largest day: 1, 2, 2.5 or 5 times a power of ten, three steps up. */
function axisOf(max: number): number[] {
  if (max <= 0) return [0, 1000, 2000, 3000];
  const raw = max / 3;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw;
  return [0, step, step * 2, step * 3];
}
const axisLabel = (n: number) => (n === 0 ? "0" : n >= 1000 ? `৳${(n / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })}k` : `৳${n}`);

type ChartProps = {
  days: AdminSalesDay[] | null;
  fresh: boolean;
  error: string | null;
  onRetry: () => void;
  range: Range;
  onRange: (range: Range) => void;
};

function SalesChart({ days, fresh, error, onRetry, range, onRange }: ChartProps) {
  const axis = axisOf(Math.max(0, ...(days ?? []).map((d) => d.sales)));
  const top = axis[3];
  const total = (days ?? []).reduce((sum, d) => sum + d.sales, 0);
  const count = (days ?? []).reduce((sum, d) => sum + d.orders, 0);
  const best = (days ?? []).reduce<AdminSalesDay | null>((b, d) => (!b || d.sales > b.sales ? d : b), null);
  const today = days?.at(-1);
  return (
    <section aria-labelledby="sales-title" className="min-w-0 overflow-hidden rounded-card border border-border bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5 md:px-[27px] md:py-[19px]">
        <h2 id="sales-title" className="font-sans text-16 font-bold text-ink md:text-18">
          {t.chartTitle(range)}
        </h2>
        <SegmentedControl
          label={t.rangeLabel}
          value={String(range)}
          onValueChange={(v) => onRange(Number(v) as Range)}
          segments={RANGES.map((r) => ({ id: String(r), label: t.ranges[r] }))}
        />
      </div>
      <div className="px-3 pt-6 pb-5 md:px-[27px] md:pt-[37px] md:pb-[50px]">
        {error ? (
          <Failed message={error} onRetry={onRetry} />
        ) : !days ? (
          <Waiting className="h-[260px]" />
        ) : (
          <>
            <p className="sr-only">
              {total === 0 || !best || !today
                ? t.noSales
                : t.chartSummary(range, formatTaka(total), count, formatTaka(best.sales), formatDate(noonOf(best.date)), formatTaka(today.sales))}
            </p>
            <div aria-hidden="true" aria-busy={!fresh} className={cn("relative h-[200px] pl-9 transition-opacity md:h-[240px] md:pl-11", !fresh && "opacity-60")}>
              {axis.map((v) => (
                <div key={v} className="absolute inset-x-0 flex items-center" style={{ bottom: `${(v / top) * 100}%` }}>
                  <span className="w-9 shrink-0 translate-y-1/2 pr-2 text-right text-11 text-muted md:w-11">{axisLabel(v)}</span>
                  <span className={cn("h-px flex-1 translate-y-1/2", v === 0 ? "bg-border-strong" : "bg-border")} />
                </div>
              ))}
              <div className={cn("relative flex h-full items-end", range === 30 ? "gap-[2px] md:gap-1" : range === 14 ? "gap-1 md:gap-[18px]" : "gap-3 md:gap-8")}>
                {days.map((d, i) => (
                  <div
                    key={d.date}
                    title={t.dayBar(formatDate(noonOf(d.date)), formatTaka(d.sales), d.orders)}
                    className={cn("min-w-0 flex-1 rounded-t-[3px]", i === days.length - 1 ? "bg-primary" : "bg-lime")}
                    style={{ height: `${(d.sales / top) * 100}%` }}
                  />
                ))}
              </div>
            </div>
            <div aria-hidden="true" className={cn("mt-2.5 flex pl-9 md:pl-11", range === 30 ? "gap-[2px] md:gap-1" : range === 14 ? "gap-1 md:gap-[18px]" : "gap-3 md:gap-8")}>
              {days.map((d, i) => (
                <span
                  key={d.date}
                  className={cn(
                    "min-w-0 flex-1 text-center text-11 text-muted md:text-13",
                    // 30 days: every third label, and always today's.
                    range === 30 && i % 3 !== (days.length - 1) % 3 && "invisible",
                    range === 14 && i % 2 !== (days.length - 1) % 2 && "max-md:invisible",
                  )}
                >
                  {Number(d.date.slice(8))}
                </span>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function ByStatus({ board }: { board: AdminDashboard | null }) {
  const counts = board?.ordersByStatus;
  const largest = counts ? Math.max(1, ...STATUSES.map((s) => counts[s])) : 1;
  return (
    <AdminCard title={t.byStatus}>
      {!counts ? (
        <Waiting />
      ) : (
        <ul className="flex flex-col gap-[19px] px-4 pt-5 pb-6 md:px-[27px] md:pt-[27px] md:pb-[29px]">
          {STATUSES.map((s) => {
            const label = en.orderStatus[s.toLowerCase() as Lowercase<typeof s>];
            return (
              <li key={s} aria-label={t.byStatusLabel(label, counts[s])}>
                <div aria-hidden="true" className="flex items-center justify-between gap-3">
                  <DashboardPill status={s} />
                  <span className="font-display text-16 font-semibold text-ink md:text-18">{counts[s].toLocaleString("en-US")}</span>
                </div>
                <div aria-hidden="true" className="mt-2.5 h-2 overflow-hidden rounded-pill bg-sand">
                  <div className="h-full rounded-pill bg-primary" style={{ width: `${Math.max(counts[s] > 0 ? 4 : 0, (counts[s] / largest) * 100)}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </AdminCard>
  );
}

const viewLink =
  "relative inline-flex items-center gap-0.5 text-14 font-semibold text-primary before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:text-15";

const orderColumns = "md:grid md:items-center md:grid-cols-[minmax(108px,1fr)_minmax(0,1.3fr)_minmax(64px,0.75fr)_minmax(68px,0.6fr)_minmax(108px,0.9fr)]";

function RecentOrders({ rows, error, onRetry }: { rows: AdminOrderRow[] | null; error: string | null; onRetry: () => void }) {
  const c = t.columns;
  const head = "text-12 font-semibold tracking-[0.06em] text-muted uppercase md:text-13";
  return (
    <AdminCard
      title={t.recent}
      action={
        <Link href={routes.adminOrders} aria-label={t.viewAllLabel} className={viewLink}>
          {t.viewAll}
          <ChevronRight size={14} strokeWidth={2.25} aria-hidden="true" />
        </Link>
      }
    >
      {error ? (
        <Failed message={error} onRetry={onRetry} className="p-4 md:p-5" />
      ) : !rows ? (
        <Waiting />
      ) : rows.length === 0 ? (
        <p className="px-4 py-12 text-center text-15 text-muted">{t.noOrders}</p>
      ) : (
        <div role="table" aria-label={t.recent}>
          <div role="rowgroup" className="max-md:sr-only">
            <div role="row" className={cn(orderColumns, "h-[58px] gap-x-3 border-b border-border bg-sand px-4 md:px-[23px]", head)}>
              <span role="columnheader">{c.order}</span>
              <span role="columnheader">{c.customer}</span>
              <span role="columnheader">{c.payment}</span>
              <span role="columnheader" className="md:text-right">
                {c.total}
              </span>
              <span role="columnheader" className="md:pl-3">
                {c.status}
              </span>
            </div>
          </div>
          <div role="rowgroup">
            {rows.map((o) => (
              <div
                role="row"
                key={o.orderNo}
                className={cn(
                  orderColumns,
                  "relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-b border-border px-4 py-3.5 last:border-b-0 hover:bg-cream md:min-h-[91px] md:px-[23px] md:py-3",
                )}
              >
                <div role="cell" className="min-w-0">
                  <Link
                    href={routes.adminOrder(o.orderNo)}
                    aria-label={t.openOrder(o.orderNo)}
                    className="font-display text-15 font-bold text-ink after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary md:text-16"
                  >
                    #{o.orderNo}
                  </Link>
                  <p className="text-13 text-muted md:text-15">{formatShortMoment(o.receivedAt)}</p>
                </div>
                <div role="cell" className="col-span-full row-start-2 min-w-0 md:col-auto md:row-auto">
                  <p className="text-14 break-words text-ink md:text-16">{o.name}</p>
                  <p className="text-13 break-words text-muted md:text-15">
                    {o.thana.nameEn}, {o.district.nameEn}
                    <span className="md:hidden"> · {en.admin.orders.methods[o.paymentMethod]}</span>
                  </p>
                </div>
                <div role="cell" className="text-15 text-ink max-md:sr-only md:text-16">
                  {en.admin.orders.methods[o.paymentMethod]}
                </div>
                <div role="cell" className="col-start-2 row-start-1 text-right font-display text-15 font-semibold text-ink md:col-auto md:row-auto md:text-16">
                  {formatTaka(o.total)}
                </div>
                <div role="cell" className="col-start-2 row-start-2 justify-self-end md:col-auto md:row-auto md:justify-self-start md:pl-3">
                  <DashboardPill status={o.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </AdminCard>
  );
}

function TopProducts({ board }: { board: AdminDashboard | null }) {
  return (
    <AdminCard title={t.topProducts}>
      {!board ? (
        <Waiting />
      ) : board.topProducts.length === 0 ? (
        <p className="px-4 py-10 text-center text-15 text-muted">{t.noTopProducts}</p>
      ) : (
        <ul className="flex flex-col gap-4 px-4 pt-5 pb-6 md:px-[27px] md:pt-[27px] md:pb-[29px]">
          {board.topProducts.map((p) => (
            <li key={p.variantId}>
              <Link href={routes.adminProduct(p.productId)} className="group flex items-center gap-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                <span className="relative size-[62px] shrink-0 overflow-hidden rounded-md bg-sand">
                  {p.imageUrl ? <Image src={p.imageUrl} alt="" fill sizes="62px" className="object-cover" /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span lang="bn" className="block text-16 leading-6 font-bold break-words text-ink group-hover:text-primary md:text-18">
                    {p.nameBn}
                  </span>
                  <span className="block text-14 break-words text-muted md:text-15">
                    {p.nameEn} · {p.sizeEn}
                  </span>
                </span>
                <span className="shrink-0 font-display text-16 font-bold text-ink md:text-18">
                  <span className="sr-only">{t.unitsSold(p.unitsSold)}</span>
                  <span aria-hidden="true">{p.unitsSold.toLocaleString("en-US")}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AdminCard>
  );
}

function LowStock({ board }: { board: AdminDashboard | null }) {
  return (
    <AdminCard
      title={t.lowStock}
      action={
        <Link href={`${routes.adminProducts}?stock=LOW_STOCK`} aria-label={t.restockLabel} className={viewLink}>
          {t.restock}
          <ChevronRight size={14} strokeWidth={2.25} aria-hidden="true" />
        </Link>
      }
    >
      {!board ? (
        <Waiting />
      ) : board.lowStockList.length === 0 ? (
        <p className="px-4 py-10 text-center text-15 text-muted">{t.allStocked}</p>
      ) : (
        <ul className="flex flex-col gap-3 px-4 pt-5 pb-6 md:px-[27px] md:pt-[25px] md:pb-[27px]">
          {board.lowStockList.map((s) => (
            <li key={s.variantId} className="flex min-h-[38px] items-center justify-between gap-3">
              <Link href={routes.adminProduct(s.productId)} className="min-w-0 text-15 break-words text-ink hover:text-primary md:text-16">
                <span lang="bn">{s.nameBn}</span> {s.sizeEn}
              </Link>
              <StatusPill status={s.stock <= 0 ? "cancelled" : "pending"} label={s.stock <= 0 ? t.outOfStock : t.left(s.stock)} />
            </li>
          ))}
        </ul>
      )}
    </AdminCard>
  );
}
