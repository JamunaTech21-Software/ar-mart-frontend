"use client";

import { useRef, useState, type FormEvent } from "react";
import { Alert, Button, Checkbox, Modal, SegmentedControl, Textarea } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, isApiError } from "@/lib/api";
import type { AdminCallLogged, AdminOrderPage, CallResult } from "@/lib/api/admin-types";

const t = en.admin.order.call;
const RESULTS: CallResult[] = ["NO_ANSWER", "CALL_LATER", "CONFIRMED"];

type CallDialogProps = {
  page: AdminOrderPage;
  onClose: () => void;
  /** The page as the server sends it back, and what to tell. */
  onLogged: (page: AdminOrderPage, smsFailed: boolean, confirmed: boolean) => void;
  /** Someone else logged a call or changed the order meanwhile. */
  onConflict: () => void;
};

/** "Log call" (not drawn in PDF 14: UI kit). "Confirmed" can confirm the order in the same step. */
export function CallDialog({ page, onClose, onLogged, onConflict }: CallDialogProps) {
  const [result, setResult] = useState<CallResult>("NO_ANSWER");
  const [note, setNote] = useState("");
  const [confirmOrder, setConfirmOrder] = useState(true);
  const [sendSms, setSendSms] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);
  const attempt = page.calls.attempts + 1;
  const confirming = result === "CONFIRMED" && confirmOrder;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.post<AdminCallLogged>(`/admin/orders/${encodeURIComponent(page.order.orderNo)}/calls`, {
        attempt,
        result,
        ...(note.trim() ? { note: note.trim() } : {}),
        confirmOrder: confirming,
        sendSms: confirming && sendSms,
      });
      onLogged(data.order, data.sms === "FAILED", confirming);
      onClose();
    } catch (err) {
      if (isApiError(err) && err.status === 409) {
        onConflict();
        onClose();
        return;
      }
      setError(adminErrorMessage(err));
      setBusy(false);
      sending.current = false;
    }
  }

  return (
    <Modal title={t.title(attempt, page.calls.planned)} onClose={onClose} busy={busy}>
      <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-4">
        <div>
          <p className="mb-2 text-15 font-semibold text-ink">{t.result}</p>
          <SegmentedControl
            label={t.result}
            value={result}
            onValueChange={(v) => setResult(v as CallResult)}
            segments={RESULTS.map((id) => ({ id, label: t.results[id] }))}
            className="flex w-full [&>button]:flex-1"
          />
        </div>
        <Textarea label={t.note} hint={t.noteHint} maxLength={500} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        {result === "CONFIRMED" ? (
          <div className="flex flex-col gap-3 rounded-md bg-green-50 p-3.5">
            <Checkbox checked={confirmOrder} onChange={(e) => setConfirmOrder(e.target.checked)} label={t.confirmOrder} />
            {confirmOrder ? (
              <Checkbox checked={sendSms} onChange={(e) => setSendSms(e.target.checked)} label={en.admin.orders.change.sms} />
            ) : null}
          </div>
        ) : null}
        {error ? <Alert tone="error">{error}</Alert> : null}
        <div className="flex flex-wrap justify-end gap-2.5">
          <Button variant="text" onClick={busy ? undefined : onClose}>
            {en.admin.orders.change.back}
          </Button>
          <Button type="submit">{busy ? t.saving : confirming ? t.saveAndConfirm : t.save}</Button>
        </div>
      </form>
    </Modal>
  );
}
