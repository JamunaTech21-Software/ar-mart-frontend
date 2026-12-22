"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Ban, CircleCheck, MessageCircle } from "lucide-react";
import { OrderPill } from "@/components/order/OrderCards";
import { Alert, Button, ButtonLink, Modal, StatusPill } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, isApiError } from "@/lib/api";
import type { AdminCustomerPage, AdminCustomerSmsResult, AdminOrderRow } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { formatDate, formatShortMoment, formatTaka } from "@/lib/format";
import { showSuccess } from "@/lib/notice";
import { AdminCard } from "../AdminCard";
import { initials, PaymentPill } from "../orders/OrderRows";
import { phoneText, SegmentPill } from "./CustomerRows";
import { CustomerSms } from "./CustomerSms";

const t = en.admin.customer;
type Failure = { text: string; notFound: boolean };

/**
 * Customer page (AM-129). Not drawn in the PDF: the layout of PDF 14 with the UI kit, orders on the left,
 * details, numbers and addresses on the right. A customer is a phone number.
 */
export function CustomerPage() {
  const phone = decodeURIComponent(usePathname().split("/").pop() ?? "");
  const [page, setPage] = useState<AdminCustomerPage | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [dialog, setDialog] = useState<"sms" | "block" | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    request.current?.abort();
    const mine = new AbortController();
    request.current = mine;
    try {
      const { data } = await api.get<AdminCustomerPage>(`/admin/customers/${encodeURIComponent(phone)}`, { signal: mine.signal });
      if (mine.signal.aborted) return;
      setPage(data);
      setFailure(null);
    } catch (err) {
      if (mine.signal.aborted) return;
      const notFound = isApiError(err) && (err.isNotFound || err.isValidation);
      setFailure({ text: notFound ? t.notFound(phone) : adminErrorMessage(err), notFound });
    }
  }, [phone]);

  useEffect(() => {
    // The state changes only after the answer.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    return () => request.current?.abort();
  }, [load]);

  if (!page) {
    return failure ? (
      <>
        <h1 className="mb-5 font-sans text-24 font-bold text-ink">{t.metaTitle}</h1>
        <Alert tone="error">{failure.text}</Alert>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {failure.notFound ? null : (
            <Button variant="outline" size="sm" onClick={() => void load()}>
              {en.account.tryAgain}
            </Button>
          )}
          <ButtonLink href={routes.adminCustomers} variant={failure.notFound ? "outline" : "text"} size="sm">
            {t.backToCustomers}
          </ButtonLink>
        </div>
      </>
    ) : (
      <p role="status" className="rounded-card border border-border bg-white px-5 py-16 text-center text-15 text-muted">
        {en.home.loading}
      </p>
    );
  }

  const { customer: c, account } = page;
  const blocked = account?.status === "BLOCKED";

  function onSent(result: AdminCustomerSmsResult) {
    setDialog(null);
    if (result.sent > 0) {
      setWarning(null);
      showSuccess(en.admin.customers.sms.done(result.sent));
    } else setWarning(en.admin.customers.sms.partly(result.sent, result.failed, result.skipped));
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <nav aria-label={en.common.breadcrumb} className="text-13 text-muted">
            <Link href={routes.adminCustomers} className="hover:text-primary">
              {en.admin.customers.title}
            </Link>
            <span aria-hidden="true"> › </span>
            <span aria-current="page">{c.name}</span>
          </nav>
          <h1 className="font-sans text-24 font-bold break-words text-ink">{c.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-14 text-muted">
            <span>{t.since(formatDate(c.firstOrderAt))}</span>
            <SegmentPill segment={c.segment} />
            {blocked ? <StatusPill status="cancelled" label={t.blocked} /> : null}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {/* A guest has no account, so there is nothing to block. */}
          {account ? (
            <Button
              variant={blocked ? "outline" : "dangerOutline"}
              size="sm"
              iconStart={blocked ? <CircleCheck size={16} strokeWidth={2} aria-hidden="true" /> : <Ban size={16} strokeWidth={2} aria-hidden="true" />}
              onClick={() => setDialog("block")}
            >
              {blocked ? t.unblock : t.block}
            </Button>
          ) : null}
          <Button size="sm" iconStart={<MessageCircle size={16} strokeWidth={2} aria-hidden="true" />} onClick={() => setDialog("sms")}>
            {t.sendSms}
          </Button>
        </div>
      </div>

      {warning ? (
        <Alert tone="warning" className="mb-5">
          {warning}
        </Alert>
      ) : null}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Details first on narrow screens: the order list can be long. */}
        <div className="flex flex-col gap-5 xl:col-start-2 xl:row-start-1">
          <DetailsCard page={page} />
          <NumbersCard page={page} />
          <AddressesCard page={page} />
        </div>
        <div className="min-w-0 xl:col-start-1 xl:row-start-1">
          <OrdersCard page={page} />
        </div>
      </div>

      {dialog === "sms" ? <CustomerSms target={{ kind: "one", phone: c.phone, name: c.name }} onClose={() => setDialog(null)} onSent={onSent} /> : null}
      {dialog === "block" && account ? (
        <BlockDialog
          page={page}
          blocked={blocked}
          onClose={() => setDialog(null)}
          onDone={(next) => {
            request.current?.abort();
            setPage(next);
            setDialog(null);
            const d = next.account?.status === "BLOCKED" ? t.blockDialog : t.unblockDialog;
            showSuccess(d.done(next.customer.name));
          }}
        />
      ) : null}
    </>
  );
}

/** Every order of the number, each one opens its order page. */
function OrdersCard({ page }: { page: AdminCustomerPage }) {
  const { orders, orderCount } = page;
  const head = "text-12 font-semibold tracking-[0.06em] whitespace-nowrap text-muted uppercase";
  const columns = "md:grid md:items-center md:grid-cols-[minmax(104px,1fr)_minmax(130px,1.1fr)_56px_minmax(84px,0.8fr)_minmax(104px,0.9fr)_minmax(112px,0.9fr)]";
  return (
    <AdminCard title={t.orders(orderCount)}>
      <div role="table" aria-label={t.orders(orderCount)}>
        <div role="rowgroup" className="max-md:sr-only">
          <div role="row" className={cn(columns, "h-[41px] border-b border-border bg-sand px-4 md:px-5", head)}>
            <span role="columnheader">{t.columns.order}</span>
            <span role="columnheader">{t.columns.date}</span>
            <span role="columnheader" className="text-right">
              {t.columns.items}
            </span>
            <span role="columnheader" className="text-right">
              {t.columns.total}
            </span>
            <span role="columnheader" className="pl-5">
              {t.columns.payment}
            </span>
            <span role="columnheader">{t.columns.status}</span>
          </div>
        </div>
        <div role="rowgroup">
          {orders.map((o) => (
            <OrderLine key={o.orderNo} order={o} columns={columns} />
          ))}
        </div>
      </div>
      {orders.length < orderCount ? <p className="px-4 py-3 text-13 text-muted md:px-5">{t.ordersShown(orders.length, orderCount)}</p> : null}
    </AdminCard>
  );
}

function OrderLine({ order: o, columns }: { order: AdminOrderRow; columns: string }) {
  return (
    <div
      role="row"
      className={cn(
        columns,
        "relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 border-b border-border px-4 py-3.5 last:border-b-0 hover:bg-cream md:min-h-[60px] md:gap-x-0 md:px-5 md:py-2",
      )}
    >
      <div role="cell" className="text-15 font-bold whitespace-nowrap text-ink">
        {/* The whole line opens the order. */}
        <Link
          href={routes.adminOrder(o.orderNo)}
          aria-label={t.openOrder(o.orderNo)}
          className="before:absolute before:inset-0 hover:text-primary focus-visible:outline-none focus-visible:before:outline-2 focus-visible:before:-outline-offset-2 focus-visible:before:outline-primary"
        >
          #{o.orderNo}
        </Link>
      </div>
      <div role="cell" className="col-start-1 row-start-2 text-13 text-muted md:col-auto md:row-auto md:text-14">
        {formatShortMoment(o.receivedAt)}
        <span className="md:hidden"> · {en.admin.orders.itemCount(o.unitCount)}</span>
      </div>
      <div role="cell" className="text-14 text-ink max-md:sr-only md:text-right">
        {o.unitCount}
      </div>
      <div role="cell" className="col-start-2 row-start-2 text-right font-display text-15 font-semibold text-ink md:col-auto md:row-auto">
        {formatTaka(o.total)}
      </div>
      <div role="cell" className="col-start-1 row-start-3 flex flex-wrap items-center gap-2 md:col-auto md:row-auto md:flex-col md:items-start md:gap-0.5 md:pl-5">
        <span className="text-14 text-ink">{en.admin.orders.methods[o.paymentMethod]}</span>
        <PaymentPill status={o.paymentStatus} />
      </div>
      <div role="cell" className="col-start-2 row-start-1 justify-self-end md:col-auto md:row-auto md:justify-self-start">
        <OrderPill status={o.status} />
      </div>
    </div>
  );
}

function DetailsCard({ page }: { page: AdminCustomerPage }) {
  const { customer: c, account } = page;
  const email = account?.email ?? c.email;
  return (
    <AdminCard title={t.details}>
      <div className="px-4 pt-5 pb-5 md:px-5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex size-[38px] shrink-0 items-center justify-center rounded-pill bg-green-100 text-13 font-bold text-green-800"
          >
            {initials(c.name)}
          </span>
          <span className="min-w-0 break-words">
            <span className="block text-15 leading-5 font-semibold text-ink">{c.name}</span>
            <span className="block text-13 leading-5 text-muted">{c.district.nameEn}</span>
          </span>
        </div>
        <Facts>
          <Fact label={t.phone}>
            <a href={`tel:+88${c.phone}`} className="font-medium hover:text-primary">
              {phoneText(c.phone)}
            </a>
          </Fact>
          <Fact label={t.email}>{email ?? "—"}</Fact>
          <Fact label={t.account}>{account ? t.accountSince(formatDate(account.createdAt)) : t.guest}</Fact>
          {account ? (
            <>
              <Fact label={t.lastLogin}>{account.lastLoginAt ? formatShortMoment(account.lastLoginAt, { withYear: true }) : t.never}</Fact>
              <Fact label={t.status}>
                {account.status === "BLOCKED" ? (
                  <span className="text-error">
                    {account.statusChangedAt
                      ? account.statusChangedBy
                        ? t.blockedBy(account.statusChangedBy, formatDate(account.statusChangedAt))
                        : t.blockedOn(formatDate(account.statusChangedAt))
                      : t.blocked}
                  </span>
                ) : (
                  t.active
                )}
              </Fact>
            </>
          ) : null}
        </Facts>
      </div>
    </AdminCard>
  );
}

function NumbersCard({ page }: { page: AdminCustomerPage }) {
  const { customer: c } = page;
  const n = t.numberNames;
  const items: [string, string][] = [
    [n.orders, String(c.orders)],
    [n.spent, formatTaka(c.totalSpent)],
    [n.average, formatTaka(Math.round(page.averageOrderValue))],
    [n.returned, String(c.returned)],
    [n.first, formatDate(c.firstOrderAt)],
    [n.last, formatDate(c.lastOrderAt)],
  ];
  return (
    <AdminCard title={t.numbers}>
      <dl className="grid grid-cols-2 gap-px bg-border md:grid-cols-3 xl:grid-cols-2">
        {items.map(([label, value]) => (
          <div key={label} className="bg-white px-4 py-3.5 md:px-5">
            <dt className="text-13 text-muted">{label}</dt>
            <dd className="mt-0.5 font-display text-18 font-bold text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </AdminCard>
  );
}

function AddressesCard({ page }: { page: AdminCustomerPage }) {
  const { lastAddress: last, account } = page;
  const a = en.account.addresses;
  return (
    <AdminCard title={t.addresses}>
      <div className="flex flex-col gap-4 px-4 pt-5 pb-5 md:px-5">
        <div>
          <h3 className="text-13 font-semibold tracking-[0.06em] text-muted uppercase">{t.lastAddress}</h3>
          <p className="mt-1 text-14 break-words text-ink">
            {last.addressLine}, {last.thana.nameEn}, {last.district.nameEn}, {last.division.nameEn}
          </p>
        </div>
        {account ? (
          <div>
            <h3 className="text-13 font-semibold tracking-[0.06em] text-muted uppercase">{t.saved}</h3>
            {account.addresses.length === 0 ? (
              <p className="mt-1 text-14 text-muted">{t.noSaved}</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-2.5">
                {account.addresses.map((x) => (
                  <li key={x.id} className="rounded-md border border-border px-3.5 py-3 text-14 break-words text-ink">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {a.labels[x.label as keyof typeof a.labels] ?? x.label}
                      {x.isDefault ? <StatusPill status="confirmed" label={t.defaultAddress} /> : null}
                    </p>
                    <p className="mt-1">
                      {x.recipientName} · {phoneText(x.phone)}
                    </p>
                    <p className="text-muted">
                      {x.addressLine}, {x.thana.nameEn}, {x.district.nameEn}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>
    </AdminCard>
  );
}

function Facts({ children }: { children: ReactNode }) {
  return <dl className="mt-4 grid grid-cols-[minmax(84px,auto)_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-14 md:grid-cols-[130px_minmax(0,1fr)]">{children}</dl>;
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd className="break-words text-ink">{children}</dd>
    </>
  );
}

type BlockDialogProps = { page: AdminCustomerPage; blocked: boolean; onClose: () => void; onDone: (next: AdminCustomerPage) => void };

/** Block or unblock, with a second click (not drawn: UI kit dialog). */
function BlockDialog({ page, blocked, onClose, onDone }: BlockDialogProps) {
  const d = blocked ? t.unblockDialog : t.blockDialog;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.patch<AdminCustomerPage>(`/admin/customers/${encodeURIComponent(page.customer.phone)}`, { blocked: !blocked });
      onDone(data);
    } catch (err) {
      setBusy(false);
      setError(adminErrorMessage(err));
    }
  }

  return (
    <Modal title={d.title(page.customer.name)} onClose={onClose} busy={busy}>
      <p className="text-15 text-ink">{d.text}</p>
      {error ? (
        <Alert tone="error" className="mt-4">
          {error}
        </Alert>
      ) : null}
      <div className="mt-5 flex flex-wrap justify-end gap-2.5">
        <Button variant="text" onClick={busy ? undefined : onClose}>
          {t.cancel}
        </Button>
        <Button variant={blocked ? "primary" : "danger"} aria-busy={busy} onClick={busy ? undefined : () => void save()}>
          {busy ? d.blocking : d.confirm}
        </Button>
      </div>
    </Modal>
  );
}
