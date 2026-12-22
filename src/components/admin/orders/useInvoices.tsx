"use client";

import { useState } from "react";
import { InvoiceView } from "@/components/order/InvoiceView";
import { en } from "@/i18n/en";
import { api } from "@/lib/api";
import { canPrintHidden, printHtml } from "@/lib/print";

/**
 * Prints the invoices of orders (PDF 13, 14): one page from the API in a hidden frame. iPhone and iPad first
 * show it with a "Print" button. `view` must be rendered by the page.
 */
export function useInvoices(onError: (err: unknown) => void) {
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState<{ title: string; html: string } | null>(null);

  async function print(orderNos: string[]) {
    if (busy) return;
    setBusy(true);
    try {
      const { data: html } = await api.get<string>("/admin/orders/invoices", {
        query: { orderNos: orderNos.join(",") },
        as: "text",
      });
      if (canPrintHidden()) printHtml(html);
      else setShown({ title: orderNos.length === 1 ? orderNos[0] : en.admin.orders.invoicesOf(orderNos.length), html });
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  }

  const view = shown ? <InvoiceView orderNo={shown.title} html={shown.html} onClose={() => setShown(null)} /> : null;
  return { print, busy, view };
}
