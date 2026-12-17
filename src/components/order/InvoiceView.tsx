"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import { Button, IconButton } from "@/components/ui";
import { en } from "@/i18n/en";

const t = en.order.invoice;

/**
 * The invoice on the whole screen, with a "Print" button, for phones that cannot print it unseen (AM-80).
 * Should the phone print the page around the invoice, globals.css leaves only the invoice on it.
 */
export function InvoiceView({ orderNo, html, onClose }: { orderNo: string; html: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    dialogRef.current?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby="invoice-title"
      onClose={onClose}
      className="invoice-view m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-white text-ink print:static print:h-auto print:overflow-visible"
    >
      <div className="sticky top-0 flex h-16 items-center justify-between gap-3 border-b border-border bg-white px-4 print:hidden">
        <h2 id="invoice-title" className="min-w-0 truncate text-18 font-bold">
          {t.title(orderNo)}
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            onClick={() => frameRef.current?.contentWindow?.print()}
            iconStart={<Printer size={16} strokeWidth={2} aria-hidden="true" />}
          >
            {t.print}
          </Button>
          <IconButton
            label={t.close}
            icon={<X size={18} strokeWidth={2} aria-hidden="true" />}
            onClick={() => dialogRef.current?.close()}
          />
        </div>
      </div>
      <iframe
        ref={frameRef}
        title={t.title(orderNo)}
        srcDoc={html}
        onLoad={(e) => setHeight(e.currentTarget.contentDocument?.documentElement.scrollHeight)}
        style={{ height }}
        className="block min-h-[calc(100dvh-64px)] w-full border-0"
      />
    </dialog>,
    document.body,
  );
}
