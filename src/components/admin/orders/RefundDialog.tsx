"use client";

import { useRef, useState, type FormEvent } from "react";
import { Alert, Button, Modal, Textarea } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, isApiError } from "@/lib/api";
import type { AdminOrderPage } from "@/lib/api/admin-types";
import { formatTaka } from "@/lib/format";

const t = en.admin.order.refund;

type RefundDialogProps = {
  page: AdminOrderPage;
  refund: NonNullable<AdminOrderPage["payment"]["refund"]>;
  onClose: () => void;
  onRefunded: (page: AdminOrderPage) => void;
  /** Load the order again, e.g. after the card system refused. */
  onReload: () => Promise<void>;
};

/**
 * The money back (not drawn in PDF 14: UI kit). Shows the exact amount and needs a second click. By card Stripe
 * pays it back; by hand it is only recorded, with how it was given back.
 */
export function RefundDialog({ page, refund, onClose, onRefunded, onReload }: RefundDialogProps) {
  const [byHand, setByHand] = useState(refund.via === "HAND");
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; canByHand: boolean } | null>(null);
  const sending = useRef(false);
  const amount = formatTaka(refund.amount);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (sending.current) return;
    if (byHand && note.trim().length === 0) return setNoteError(t.noteMissing);
    // The first click only asks once more.
    if (!sure) return setSure(true);
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.post<AdminOrderPage>(`/admin/orders/${encodeURIComponent(page.order.orderNo)}/refund`, {
        amount: refund.amount,
        ...(byHand ? { byHand: true, note: note.trim() } : {}),
      });
      onRefunded(data);
      onClose();
    } catch (err) {
      // Refused by the card system, or done meanwhile: the page shows how it is now.
      const refused = isApiError(err) && err.status === 409;
      if (refused) await onReload();
      // No answer: the server makes sure the money cannot go back twice.
      const unsure = isApiError(err) && (err.isNetwork || err.status >= 500);
      setError({ text: unsure ? t.unsure : adminErrorMessage(err), canByHand: refused && !byHand });
      setSure(false);
      setBusy(false);
      sending.current = false;
    }
  }

  return (
    <Modal title={t.title(page.order.orderNo)} onClose={onClose} busy={busy}>
      <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-4">
        <div className="rounded-md bg-sand px-4 py-3.5">
          <p className="text-14 text-muted">{byHand ? t.byHandLabel : t.toCardLabel}</p>
          <p className="font-display text-24 font-bold text-ink">{amount}</p>
        </div>
        <p className="text-15 text-ink">{byHand ? t.byHandText : t.toCardText}</p>
        {byHand ? (
          <Textarea
            label={t.note}
            required
            hint={t.noteHint}
            maxLength={500}
            rows={2}
            value={note}
            error={noteError}
            onChange={(e) => {
              setNote(e.target.value);
              setNoteError(null);
              setSure(false);
            }}
          />
        ) : null}
        {error ? (
          <Alert tone="error">
            <p>{error.text}</p>
            {error.canByHand ? (
              <button
                type="button"
                onClick={() => {
                  setByHand(true);
                  setError(null);
                }}
                className="mt-1.5 font-semibold underline"
              >
                {t.switchToHand}
              </button>
            ) : null}
          </Alert>
        ) : null}
        {sure ? (
          <Alert tone="warning">{t.sure(amount)}</Alert>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2.5">
          <Button variant="text" onClick={busy ? undefined : onClose}>
            {en.admin.orders.change.back}
          </Button>
          <Button type="submit" variant={sure ? "danger" : "primary"}>
            {busy ? t.busy : sure ? t.yes(amount) : error && !error.canByHand ? en.account.tryAgain : t.go(amount)}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
