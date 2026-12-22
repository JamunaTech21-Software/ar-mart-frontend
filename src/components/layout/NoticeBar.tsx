"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Alert, Toast } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { openCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { clearNotice, showFlash, useNotice } from "@/lib/notice";
import { WithPathname } from "./WithPathname";

const SHOW_MS = 6000;
const actionClass =
  "relative rounded-xs before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime";

/**
 * Shows the messages of lib/notice at the top right for a few seconds (alerts and dark toast of PDF 32).
 * In the shop it starts below the cart button of the header on desktop, so the new total stays visible; in
 * the admin panel below the top bar. It lies above open dialogs such as the cart drawer.
 */
export function NoticeBar({ place = "store" }: { place?: "store" | "admin" }) {
  return <WithPathname>{(pathname) => <NoticeBarView pathname={pathname} place={place} />}</WithPathname>;
}

function NoticeBarView({ pathname, place }: { pathname: string; place: "store" | "admin" }) {
  const notice = useNotice();
  const bar = useRef<HTMLDivElement>(null);
  const onCartPage = pathname === routes.cart;

  // A message from the page before, e.g. "You are signed out".
  useEffect(() => showFlash(), []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(clearNotice, SHOW_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  // Opened again for each message, so it comes above a dialog that opened later.
  useEffect(() => {
    const el = bar.current;
    if (!el?.showPopover) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (notice) el.showPopover();
  }, [notice]);

  const box = "pointer-events-auto w-full max-w-[400px]";
  return (
    <div
      ref={bar}
      popover="manual"
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-auto m-0 h-auto w-auto overflow-visible border-0 bg-transparent p-0",
        "top-[calc(16px+env(safe-area-inset-top))] z-50 justify-end px-4 [&:popover-open]:flex",
        place === "store" ? "lg:top-[112px] lg:px-6" : "lg:top-[76px] lg:px-7",
      )}
    >
      {!notice ? null : notice.kind === "addedToCart" || notice.kind === "success" ? (
        <Toast
          key={notice.id}
          className={box}
          message={notice.message}
          action={
            notice.action ? (
              <Link href={notice.action.href} onClick={clearNotice} className={actionClass}>
                {notice.action.label}
              </Link>
            ) : notice.kind === "addedToCart" && !onCartPage ? (
              <button type="button" onClick={() => openCart()} className={actionClass}>
                {en.cart.viewCart}
              </button>
            ) : null
          }
        />
      ) : (
        <Alert key={notice.id} tone={notice.kind} className={`${box} shadow-toast`}>
          {notice.message}
        </Alert>
      )}
    </div>
  );
}
