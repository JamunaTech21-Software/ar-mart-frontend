"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Search } from "lucide-react";
import { OrderPill } from "@/components/order/OrderCards";
import { StatusPill } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { adminSessionEnded } from "@/lib/admin-session";
import { api, ClientErrorCode, isApiError, userMessage } from "@/lib/api";
import type { AdminSearchResult } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { leaveTo } from "@/lib/leave-question";
import { useDismiss } from "@/lib/dismiss";
import { formatTaka } from "@/lib/format";

const t = en.admin.search;
const MIN_LENGTH = 2;
const WAIT_MS = 300;

type Answer = { q: string; result: AdminSearchResult | null; error: string | null };
type Option = { href: string; content: ReactNode };

/**
 * Search in the top bar (PDF 12): orders, products and customers in one list. The PDF shows it closed only;
 * the list uses the parts of the UI kit. Arrows choose, Enter opens (the first result if none is chosen),
 * Escape closes. The list is a combobox for screen readers, so the focus stays in the field.
 */
export function AdminSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  /** The page the list was opened on: opening another page closes it. */
  const [openOn, setOpenOn] = useState<string | null>(null);
  const [active, setActive] = useState(-1);

  const q = text.trim();
  const long = q.length >= MIN_LENGTH;
  const open = long && openOn === pathname;
  // An older answer stays on screen while the next one is on its way, but only the right one can be opened by Enter.
  const current = answer?.q === q;
  const groups = answer?.result ? toGroups(answer.result) : [];
  const options = groups.flatMap((group) => group.options);

  useDismiss(rootRef, open, () => setOpenOn(null));

  useEffect(() => {
    if (!long) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get<AdminSearchResult>("/admin/search", { query: { q }, signal: abort.signal });
        if (!abort.signal.aborted) setAnswer({ q, result: data, error: null });
      } catch (err) {
        if (abort.signal.aborted || (isApiError(err) && err.code === ClientErrorCode.ABORTED)) return;
        if (isApiError(err) && err.isUnauthorized) return adminSessionEnded();
        setAnswer({ q, result: null, error: userMessage(err) });
      }
    }, WAIT_MS);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [q, long]);

  function choose(index: number) {
    setActive(index);
    document.getElementById(`${id}-${index}`)?.scrollIntoView({ block: "nearest" });
  }

  function onKeyDown(e: KeyboardEvent) {
    // Enter and arrows belong to the keyboard that is still composing a Bangla word.
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpenOn(null);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!long) return;
      e.preventDefault();
      if (!open) return setOpenOn(pathname);
      if (options.length === 0) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      choose(active < 0 && step < 0 ? options.length - 1 : (active + step + options.length) % options.length);
    } else if (e.key === "Enter") {
      const option = options[active] ?? options[0];
      if (!open || !current || !option) return;
      e.preventDefault();
      setOpenOn(null);
      leaveTo(option.href, router.push);
    }
  }

  return (
    <div ref={rootRef} role="search" className="relative min-w-0 flex-1 md:max-w-[420px]">
      <Search
        size={16}
        strokeWidth={2}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted"
      />
      <input
        type="search"
        role="combobox"
        aria-label={en.admin.topBar.search}
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        maxLength={100}
        placeholder={en.admin.topBar.search}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setActive(-1);
          setOpenOn(pathname);
        }}
        onFocus={() => setOpenOn(pathname)}
        onClick={() => setOpenOn(pathname)}
        onKeyDown={onKeyDown}
        className="h-10 w-full truncate rounded-md border border-border bg-sand pr-3.5 pl-[39px] text-14 text-ink outline-none placeholder:text-muted focus:border-primary [&::-webkit-search-cancel-button]:hidden"
      />
      {open ? (
        <div className="absolute inset-x-0 top-full mt-2 max-h-[min(560px,calc(100dvh-84px))] overflow-y-auto overscroll-contain rounded-lg border border-border bg-white py-2 shadow-toast max-md:fixed max-md:inset-x-(--gutter) max-md:top-admin-topbar max-md:mt-1">
          <p role="status" className={options.length > 0 && current ? "sr-only" : "px-4 py-2 text-14 text-muted"}>
            {!current ? t.searching : answer.error ?? (options.length > 0 ? t.found(options.length) : t.none(q))}
          </p>
          <div id={`${id}-list`} role="listbox" aria-label={en.admin.topBar.search}>
            {groups.map((group) => (
              <div key={group.title} role="group" aria-label={group.title}>
                <p
                  aria-hidden="true"
                  className="px-4 pt-2 pb-1 text-11 font-semibold tracking-[0.14em] text-muted uppercase"
                >
                  {group.title}
                </p>
                {group.options.map((option) => {
                  const index = options.indexOf(option);
                  return (
                    <Link
                      key={option.href}
                      id={`${id}-${index}`}
                      role="option"
                      aria-selected={index === active}
                      tabIndex={-1}
                      href={option.href}
                      onClick={() => setOpenOn(null)}
                      onPointerMove={() => setActive(index)}
                      className={cn("flex min-h-13 items-center gap-3 px-4 py-1.5", index === active && "bg-green-50")}
                    >
                      {option.content}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function toGroups({ orders, products, customers }: AdminSearchResult): { title: string; options: Option[] }[] {
  return [
    {
      title: t.orders,
      options: orders.map((o) => ({
        href: routes.adminOrder(o.orderNo),
        content: (
          <>
            <TwoLines first={`#${o.orderNo}`} second={`${o.customerName} · ${o.phone}`} />
            <span className="font-display text-14 font-semibold text-ink max-md:hidden">{formatTaka(o.total)}</span>
            {/* Staff see "Shipped" (PDF 12), customers "On the way". */}
            {o.status === "SHIPPED" ? <StatusPill status="shipped" /> : <OrderPill status={o.status} />}
          </>
        ),
      })),
    },
    {
      title: t.products,
      options: products.map((p) => ({
        href: routes.adminProduct(p.id),
        content: (
          <>
            <span className="relative size-9 shrink-0 overflow-hidden rounded-sm bg-sand">
              {p.imageUrl ? <Image src={p.imageUrl} alt="" fill sizes="36px" className="object-cover" /> : null}
            </span>
            <TwoLines first={p.nameBn} second={[p.nameEn, p.sku].filter(Boolean).join(" · ")} />
            {p.status === "DRAFT" ? <StatusPill status="returned" label={t.draft} /> : null}
          </>
        ),
      })),
    },
    {
      title: t.customers,
      options: customers.map((c) => ({
        // A customer is a phone number (AM-125); an account without one is found by its email.
        href: c.phone ? routes.adminCustomer(c.phone) : `${routes.adminCustomers}?q=${encodeURIComponent(c.email ?? c.name)}`,
        content: <TwoLines first={c.name} second={[c.phone, c.email].filter(Boolean).join(" · ")} />,
      })),
    },
  ].filter((group) => group.options.length > 0);
}

function TwoLines({ first, second }: { first: string; second: string }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block truncate text-14 leading-5 font-semibold text-ink">{first}</span>
      <span className="block truncate text-13 leading-5 text-muted">{second}</span>
    </span>
  );
}
