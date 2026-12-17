"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui";
import { en } from "@/i18n/en";
import { userMessage } from "@/lib/api";
import type { OrderStatusCode } from "@/lib/api/order-types";
import { cn } from "@/lib/cn";
import { showError } from "@/lib/notice";
import { getInvoice } from "@/lib/order";
import { canPrintHidden, printHtml } from "@/lib/print";
import { InvoiceView } from "./InvoiceView";

type InvoiceButtonProps = Pick<ButtonProps, "variant" | "size" | "className"> & {
  order: { orderNo: string; status: OrderStatusCode };
};

/** Prints the invoice, which the API makes as a page of its own (AM-70, AM-80). */
export function InvoiceButton({ order, className, ...style }: InvoiceButtonProps) {
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState<string | null>(null);
  // There is no invoice before the payment.
  if (order.status === "AWAITING_PAYMENT") return null;

  async function open() {
    if (busy) return;
    setBusy(true);
    try {
      const html = await getInvoice(order.orderNo);
      if (canPrintHidden()) printHtml(html);
      else setShown(html);
    } catch (err) {
      showError(userMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        {...style}
        aria-busy={busy}
        onClick={() => void open()}
        iconStart={<Printer size={16} strokeWidth={2} aria-hidden="true" />}
        className={cn(className, busy && "opacity-60")}
      >
        {en.order.invoice.button}
      </Button>
      {shown === null ? null : <InvoiceView orderNo={order.orderNo} html={shown} onClose={() => setShown(null)} />}
    </>
  );
}
