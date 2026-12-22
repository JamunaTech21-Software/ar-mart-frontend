"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Banknote, Check, Printer } from "lucide-react";
import { Alert, Button, ButtonLink, type AlertTone } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { showSuccess } from "@/lib/notice";
import { loadAdminCounts } from "@/lib/admin-counts";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, isApiError } from "@/lib/api";
import type { AdminOrderPage, AdminStatusChanged } from "@/lib/api/admin-types";
import type { OrderStatusCode } from "@/lib/api/order-types";
import { formatShortMoment, formatTaka } from "@/lib/format";
import { CallDialog } from "./CallDialog";
import { CourierCard } from "./CourierCard";
import { CustomerCard, CustomerNote } from "./CustomerCard";
import { OrderItemsCard } from "./OrderItemsCard";
import { OrderTimeline } from "./OrderTimeline";
import { RefundDialog } from "./RefundDialog";
import { StatusDialog, type StatusAction } from "./StatusDialog";
import { UpdateStatus, type StatusChange } from "./UpdateStatus";
import { useInvoices } from "./useInvoices";

const t = en.admin.order;
type Notice = { tone: AlertTone; lines: string[] };
type Failure = { text: string; notFound: boolean };

/** Order page (PDF 14, AM-115, AM-116, AM-118). */
export function OrderPage() {
  const orderNo = decodeURIComponent(usePathname().split("/").pop() ?? "");
  const [page, setPage] = useState<AdminOrderPage | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [notice, setInline] = useState<Notice | null>(null);
  /** A success goes to the message at the top right (PDF 32); problems stay on the page. */
  function setNotice(next: Notice | null) {
    setInline(next?.tone === "success" ? null : next);
    if (next?.tone === "success") showSuccess(next.lines.join(" "));
  }
  const [asking, setAsking] = useState<StatusAction | null>(null);
  const [dialog, setDialog] = useState<"call" | "refund" | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);
  const invoices = useInvoices((err) => setNotice({ tone: "error", lines: [adminErrorMessage(err)] }));

  const load = useCallback(async () => {
    request.current?.abort();
    const mine = new AbortController();
    request.current = mine;
    try {
      const { data } = await api.get<AdminOrderPage>(`/admin/orders/${encodeURIComponent(orderNo)}`, { signal: mine.signal });
      if (mine.signal.aborted) return;
      setPage(data);
      setFailure(null);
    } catch (err) {
      if (mine.signal.aborted) return;
      const notFound = isApiError(err) && (err.isNotFound || err.isValidation);
      setFailure({ text: notFound ? t.notFound(orderNo) : adminErrorMessage(err), notFound });
    }
  }, [orderNo]);

  useEffect(() => {
    // The state changes only after the answer.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    return () => request.current?.abort();
  }, [load]);

  useEffect(() => {
    if (notice) noticeRef.current?.scrollIntoView({ block: "nearest" });
  }, [notice]);

  /** Saves the next status; on 409 the page shows what somebody else did. Throws other errors. */
  async function change(from: OrderStatusCode, { status, ...rest }: StatusChange) {
    setNotice(null);
    try {
      const { data } = await api.patch<AdminStatusChanged>(`/admin/orders/${encodeURIComponent(orderNo)}/status`, { from, status, ...rest });
      const done = t.saved(t.statuses[status]);
      setNotice(data.sms === "FAILED" ? { tone: "warning", lines: [done, t.smsFailed] } : { tone: "success", lines: [done] });
    } catch (err) {
      if (!isApiError(err) || err.status !== 409) throw err;
      setNotice({ tone: "warning", lines: [t.changedMeanwhile] });
    }
    void loadAdminCounts();
    await load();
  }

  /** After a call or a refund the server sends the whole page back. */
  function showPage(next: AdminOrderPage, lines: string[], tone: AlertTone = "success") {
    request.current?.abort();
    setPage(next);
    setFailure(null);
    setNotice({ tone, lines });
    void loadAdminCounts();
  }

  if (failure && !page) {
    return (
      <>
        <h1 className="mb-5 font-sans text-24 font-bold text-ink">{t.title(orderNo)}</h1>
        <Alert tone="error">{failure.text}</Alert>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {failure.notFound ? null : (
            <Button variant="outline" size="sm" onClick={() => void load()}>
              {en.account.tryAgain}
            </Button>
          )}
          <ButtonLink href={routes.adminOrders} variant={failure.notFound ? "outline" : "text"} size="sm">
            {t.backToOrders}
          </ButtonLink>
        </div>
      </>
    );
  }
  if (!page) {
    return (
      <p role="status" className="rounded-card border border-border bg-white px-5 py-16 text-center text-15 text-muted">
        {en.home.loading}
      </p>
    );
  }

  const { order } = page;
  const canConfirm = page.nextStatuses.includes("CONFIRMED");
  const canCancel = page.nextStatuses.includes("CANCELLED");
  const refund = page.payment.refund;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <nav aria-label={en.common.breadcrumb} className="text-13 text-muted">
            <Link href={routes.adminOrders} className="hover:text-primary">
              {en.admin.orders.title}
            </Link>
            <span aria-hidden="true"> › </span>
            <span aria-current="page">#{order.orderNo}</span>
          </nav>
          <h1 className="font-sans text-24 font-bold break-words text-ink">{t.title(order.orderNo)}</h1>
          <p className="mt-0.5 text-14 text-muted">
            {t.placed(formatShortMoment(page.receivedAt, { withYear: true }), t.methodNames[order.paymentMethod])}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="text"
            size="sm"
            aria-busy={invoices.busy}
            iconStart={<Printer size={16} strokeWidth={2} aria-hidden="true" />}
            onClick={() => {
              setNotice(null);
              void invoices.print([order.orderNo]);
            }}
          >
            {t.invoice}
          </Button>
          {refund ? (
            <Button
              variant="outline"
              size="sm"
              iconStart={<Banknote size={16} strokeWidth={2} aria-hidden="true" />}
              onClick={() => setDialog("refund")}
            >
              {t.refund.button(formatTaka(refund.amount))}
            </Button>
          ) : null}
          {canCancel ? (
            <Button variant="dangerOutline" size="sm" onClick={() => setAsking("cancel")}>
              {t.cancel}
            </Button>
          ) : null}
          {canConfirm ? (
            <Button size="sm" iconStart={<Check size={16} strokeWidth={2.25} aria-hidden="true" />} onClick={() => setAsking("confirm")}>
              {t.confirm}
            </Button>
          ) : null}
        </div>
      </div>

      {notice || failure ? (
        <div ref={noticeRef} className="mb-5 scroll-mt-20">
          <Alert tone={failure ? "error" : (notice?.tone ?? "info")}>
            {failure ? <p>{failure.text}</p> : notice?.lines.map((line, i) => <p key={i}>{line}</p>)}
          </Alert>
        </div>
      ) : null}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <OrderItemsCard page={page} />
        <div className="flex flex-col gap-5 xl:col-start-2 xl:row-span-2 xl:row-start-1">
          <UpdateStatus key={order.status} page={page} onSave={(next) => change(order.status, next)} />
          <CustomerCard page={page} />
          <CourierCard
            key={`${order.status}-${page.consignment.saved?.trackingCode ?? ""}`}
            page={page}
            onPage={showPage}
            onReload={async () => {
              setNotice({ tone: "warning", lines: [t.changedMeanwhile] });
              await load();
            }}
          />
          <CustomerNote note={order.note} />
        </div>
        <OrderTimeline
          page={page}
          onPage={(next) => {
            request.current?.abort();
            setPage(next);
            setNotice(null);
          }}
          onLogCall={() => setDialog("call")}
          className="xl:col-start-1 xl:row-start-2"
        />
      </div>
      {dialog === "call" ? (
        <CallDialog
          page={page}
          onClose={() => setDialog(null)}
          onLogged={(next, smsFailed, confirmed) =>
            showPage(
              next,
              [confirmed ? t.call.loggedAndConfirmed : t.call.logged, ...(smsFailed ? [t.smsFailed] : [])],
              smsFailed ? "warning" : "success",
            )
          }
          onConflict={() => {
            setNotice({ tone: "warning", lines: [t.call.conflict] });
            void load();
          }}
        />
      ) : null}
      {dialog === "refund" && refund ? (
        <RefundDialog
          page={page}
          refund={refund}
          onClose={() => setDialog(null)}
          onRefunded={(next) => showPage(next, [t.refund.done(formatTaka(refund.amount))])}
          onReload={load}
        />
      ) : null}

      {asking ? (
        <StatusDialog
          action={asking}
          orderNos={[order.orderNo]}
          onClose={() => setAsking(null)}
          onConfirm={(choice) => change(order.status, { status: asking === "confirm" ? "CONFIRMED" : "CANCELLED", ...choice })}
        />
      ) : null}
      {invoices.view}
    </>
  );
}
