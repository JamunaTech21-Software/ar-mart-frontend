"use client";

import { useRef, useState, type FormEvent } from "react";
import { Alert, Button, Checkbox, Modal, Select, TextInput } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";

const t = en.admin.orders.change;
const OTHER = "other";

export type StatusAction = "confirm" | "cancel";
export type StatusChoice = { sendSms: boolean; reason?: string };

type StatusDialogProps = {
  action: StatusAction;
  /** The order numbers it is about. */
  orderNos: string[];
  /** The tick of "Send SMS to customer" when it opens. */
  initialSms?: boolean;
  onClose: () => void;
  /** Throws to keep the dialog open with the message. */
  onConfirm: (choice: StatusChoice) => Promise<void>;
};

/** Confirm or cancel orders, with "Send SMS to customer"; cancelling asks why (not drawn: UI kit). */
export function StatusDialog({ action, orderNos, initialSms = true, onClose, onConfirm }: StatusDialogProps) {
  const [sendSms, setSendSms] = useState(initialSms);
  const [pick, setPick] = useState("");
  const [own, setOwn] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reasonError, setReasonError] = useState<string | null>(null);
  // A second click before the first one is done.
  const sending = useRef(false);
  const cancel = action === "cancel";
  const one = orderNos.length === 1 ? orderNos[0] : null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (sending.current) return;
    const reason = (pick === OTHER ? own : pick).trim();
    if (cancel && reason.length < 3) {
      setReasonError(pick === OTHER ? t.reasonShort : t.reasonMissing);
      return;
    }
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      await onConfirm({ sendSms, reason: cancel ? reason : undefined });
      onClose();
    } catch (err) {
      setError(adminErrorMessage(err));
      setBusy(false);
      sending.current = false;
    }
  }

  return (
    <Modal title={one ? t.title[action](one) : t.titleMany[action](orderNos.length)} onClose={onClose} busy={busy}>
      <form onSubmit={submit} noValidate aria-busy={busy}>
        <p className="text-15 text-ink">{t.text[action]}</p>
        {cancel ? (
          <div className="mt-4 flex flex-col gap-3">
            <Select
              label={t.reason}
              required
              value={pick}
              error={pick === OTHER ? undefined : reasonError}
              onChange={(e) => {
                setPick(e.target.value);
                setReasonError(null);
              }}
            >
              <option value="">{t.choose}</option>
              {t.reasons.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
              <option value={OTHER}>{t.otherReason}</option>
            </Select>
            {pick === OTHER ? (
              <TextInput
                label={t.ownReason}
                required
                maxLength={300}
                value={own}
                error={reasonError}
                hint={t.reasonHint}
                onChange={(e) => {
                  setOwn(e.target.value);
                  setReasonError(null);
                }}
              />
            ) : null}
          </div>
        ) : null}
        <Checkbox checked={sendSms} onChange={(e) => setSendSms(e.target.checked)} label={t.sms} className="mt-4" />
        {error ? (
          <Alert tone="error" className="mt-4">
            {error}
          </Alert>
        ) : null}
        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <Button variant="text" onClick={busy ? undefined : onClose}>
            {t.back}
          </Button>
          <Button type="submit" variant={cancel ? "danger" : "primary"}>
            {busy ? t.busy[action] : t.confirm[action]}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
