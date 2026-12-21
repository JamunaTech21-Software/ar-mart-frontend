"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Bell, Box, CircleAlert, Star } from "lucide-react";
import { Alert, Button, IconButton } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { loadAdminCounts, setAdminCounts, useAdminCounts } from "@/lib/admin-counts";
import { adminSessionEnded } from "@/lib/admin-session";
import { api, isApiError, userMessage } from "@/lib/api";
import type { AdminCounts, AdminNotification } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { useDismiss } from "@/lib/dismiss";
import { formatMoment } from "@/lib/format";
import { JarIcon } from "./icons";

const t = en.admin.notifications;
const PER_PAGE = 10;

/**
 * Bell with the number of unread notifications (PDF 12) and their list. The PDF shows it closed only.
 * The list is loaded each time it opens. Opening a notification marks it as read, for this person only.
 */
export function AdminBell() {
  const { unreadNotifications } = useAdminCounts();
  const pathname = usePathname();
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  /** Answers of an earlier opening are ignored. */
  const round = useRef(0);
  const [openOn, setOpenOn] = useState<string | null>(null);
  const [list, setList] = useState<AdminNotification[] | null>(null);
  /** The page "Show more" asks for; null when there are no more. */
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = openOn === pathname;

  const close = useCallback(() => setOpenOn(null), []);
  useDismiss(rootRef, open, close);

  function failed(err: unknown) {
    if (isApiError(err) && err.isUnauthorized) adminSessionEnded();
    else setError(userMessage(err));
  }

  async function loadPage(page: number, loaded: AdminNotification[]) {
    const mine = round.current;
    setBusy(true);
    setError(null);
    try {
      const { data, meta } = await api.get<AdminNotification[]>("/admin/notifications", {
        query: { page, limit: PER_PAGE },
      });
      if (mine !== round.current) return;
      // A new entry moves the others to the next page: do not show one twice.
      setList([...loaded, ...data.filter((n) => !loaded.some((old) => old.id === n.id))]);
      setNextPage(meta && meta.page < meta.totalPages ? meta.page + 1 : null);
    } catch (err) {
      if (mine === round.current) failed(err);
    } finally {
      if (mine === round.current) setBusy(false);
    }
  }

  function toggle() {
    if (open) return close();
    round.current++;
    setList(null);
    setNextPage(null);
    setOpenOn(pathname);
    void loadPage(1, []);
    void loadAdminCounts();
  }

  /** Without ids: all of them. The answer has the new numbers for the bell and the menu. */
  async function markRead(ids?: number[]) {
    setError(null);
    try {
      const { data } = await api.post<AdminCounts>("/admin/notifications/read", ids ? { ids } : {});
      setAdminCounts(data);
      setList((now) => now && now.map((n) => (!ids || ids.includes(n.id) ? { ...n, isRead: true } : n)));
    } catch (err) {
      failed(err);
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      rootRef.current?.querySelector("button")?.focus();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const links = [...(panelRef.current?.querySelectorAll("a") ?? [])];
      if (links.length === 0) return;
      e.preventDefault();
      const at = links.findIndex((link) => link === document.activeElement);
      const step = e.key === "ArrowDown" ? 1 : -1;
      const next = at < 0 && step < 0 ? links.length - 1 : (at + step + links.length) % links.length;
      links[next]?.focus();
    }
  }

  return (
    <div ref={rootRef} onKeyDown={onKeyDown} className="relative flex shrink-0 md:ml-auto">
      <IconButton
        label={en.admin.topBar.notifications}
        icon={<Bell size={18} strokeWidth={2} aria-hidden="true" />}
        badge={unreadNotifications}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={(e) => {
          // Safari does not focus a clicked button, and the keys work from the focus.
          e.currentTarget.focus();
          toggle();
        }}
      />
      {open ? (
        <div
          ref={panelRef}
          id={panelId}
          role="region"
          aria-label={en.admin.topBar.notifications}
          className="absolute top-full right-0 mt-2 flex max-h-[min(560px,calc(100dvh-84px))] w-[380px] flex-col overflow-hidden rounded-lg border border-border bg-white shadow-toast max-md:fixed max-md:inset-x-(--gutter) max-md:top-admin-topbar max-md:mt-1 max-md:w-auto"
        >
          <div className="flex min-h-13 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
            <h2 className="font-sans text-16 font-bold text-ink">{en.admin.topBar.notifications}</h2>
            {unreadNotifications > 0 ? (
              <button
                type="button"
                onClick={() => void markRead()}
                className="min-h-control text-14 font-medium text-primary hover:underline"
              >
                {t.markAll}
              </button>
            ) : null}
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain">
            {error ? (
              <Alert tone="error" className="m-3">
                {error}
              </Alert>
            ) : null}
            {list && list.length > 0 ? (
              <ul>
                {list.map((n) => (
                  <li key={n.id} className="border-b border-border last:border-b-0">
                    <Entry
                      notification={n}
                      onOpen={() => {
                        close();
                        if (!n.isRead) void markRead([n.id]);
                      }}
                    />
                  </li>
                ))}
              </ul>
            ) : busy || list ? (
              <p role="status" className="px-4 py-8 text-center text-14 text-muted">
                {list ? t.empty : en.home.loading}
              </p>
            ) : null}
            {list && nextPage ? (
              <div className="border-t border-border p-3">
                <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  aria-disabled={busy}
                  onClick={() => {
                    if (!busy) void loadPage(nextPage, list);
                  }}
                >
                  {busy ? en.home.loading : t.more}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Entry({ notification: n, onOpen }: { notification: AdminNotification; onOpen: () => void }) {
  const { href, text, icon, tone } = describe(n);
  return (
    <Link
      href={href}
      onClick={onOpen}
      className="flex items-start gap-3 px-4 py-3 hover:bg-green-50 focus-visible:bg-green-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
    >
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-md", tone)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-14 leading-5 text-ink", !n.isRead && "font-semibold")}>{text}</span>
        <span className="block text-13 leading-5 text-muted">{formatMoment(n.createdAt)}</span>
      </span>
      {n.isRead ? null : (
        <span className="mt-1.5 size-2 shrink-0 rounded-pill bg-rust">
          <span className="sr-only">{t.unread}</span>
        </span>
      )}
    </Link>
  );
}

const icon = { size: 18, strokeWidth: 2, "aria-hidden": true } as const;

/** The API sends data, not sentences. Icons and colours follow the cards of PDF 12. */
function describe({ order, stock, review }: AdminNotification): {
  href: string;
  text: string;
  icon: ReactNode;
  tone: string;
} {
  if (order) {
    return {
      href: routes.adminOrder(order.orderNo),
      text: t.newOrder(order.orderNo, order.customerName),
      icon: <Box {...icon} />,
      tone: "bg-info-bg text-info-text",
    };
  }
  if (stock) {
    const product = `${stock.nameEn} ${stock.labelEn}`;
    const out = stock.left <= 0;
    return {
      href: routes.adminProduct(stock.productId),
      text: out ? t.outOfStock(product) : t.lowStock(product, stock.left),
      icon: out ? <CircleAlert {...icon} /> : <JarIcon />,
      tone: out ? "bg-error-bg text-error-text" : "bg-warning-bg text-warning-text",
    };
  }
  if (review) {
    return {
      href: routes.adminProduct(review.productId),
      text: t.newReview(review.nameEn, review.rating, review.authorName),
      icon: <Star {...icon} />,
      tone: "bg-green-50 text-primary",
    };
  }
  return { href: routes.admin, text: en.admin.topBar.notifications, icon: <Bell {...icon} />, tone: "bg-sand text-muted" };
}
