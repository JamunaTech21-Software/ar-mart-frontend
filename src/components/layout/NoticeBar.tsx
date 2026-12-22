"use client";

import { useEffect } from "react";
import { Alert, Toast } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { openCart } from "@/lib/cart";
import { clearNotice, useNotice } from "@/lib/notice";
import { WithPathname } from "./WithPathname";

const SHOW_MS = 6000;

/**
 * Shows the messages of lib/notice at the top right for a few seconds (alerts and dark toast of PDF 32).
 * On desktop it starts below the cart button of the header, so the new total stays visible.
 */
export function NoticeBar() {
  return <WithPathname>{(pathname) => <NoticeBarView pathname={pathname} />}</WithPathname>;
}

function NoticeBarView({ pathname }: { pathname: string }) {
  const notice = useNotice();
  const onCartPage = pathname === routes.cart;

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(clearNotice, SHOW_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  if (!notice) return null;
  const box = "pointer-events-auto w-full max-w-[400px]";
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(16px+env(safe-area-inset-top))] z-50 flex justify-end px-4 lg:top-[112px] lg:px-6">
      {notice.kind === "addedToCart" ? (
        <Toast
          key={notice.id}
          className={box}
          message={notice.message}
          action={
            onCartPage ? null : (
              <button
                type="button"
                onClick={() => openCart()}
                className="relative rounded-xs before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
              >
                {en.cart.viewCart}
              </button>
            )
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
