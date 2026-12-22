"use client";

import { useRef, useState, type FormEvent } from "react";
import { Alert, Button, Checkbox, Select } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import type { AdminOrderPage } from "@/lib/api/admin-types";
import type { OrderStatusCode } from "@/lib/api/order-types";
import { AdminCard } from "../AdminCard";
import { StatusDialog } from "./StatusDialog";

const t = en.admin.order;
/** No SMS goes out for these (AM-109). */
const SILENT: OrderStatusCode[] = ["PACKED", "RETURNED"];

export type StatusChange = { status: OrderStatusCode; sendSms: boolean; reason?: string; restock?: boolean };

type UpdateStatusProps = {
  page: AdminOrderPage;
  /** Throws to show the message in the card. */
  onSave: (change: StatusChange) => Promise<void>;
};

/** "Update status" with "Send SMS to customer" (PDF 14). Only the statuses the server allows; cancelling asks why. */
export function UpdateStatus({ page, onSave }: UpdateStatusProps) {
  const options = page.nextStatuses;
  const [status, setStatus] = useState<OrderStatusCode | "">(options[0] ?? "");
  const [sendSms, setSendSms] = useState(true);
  const [restock, setRestock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [askReason, setAskReason] = useState(false);
  const saving = useRef(false);

  if (options.length === 0) {
    return (
      <AdminCard title={t.update.title}>
        <p className="px-4 py-5 text-14 text-muted md:px-5">{t.update.final}</p>
      </AdminCard>
    );
  }

  const silent = status !== "" && SILENT.includes(status);

  async function save(change: StatusChange) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError(null);
    try {
      await onSave(change);
    } catch (err) {
      setError(adminErrorMessage(err));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (status === "" || saving.current) return;
    if (status === "CANCELLED") return setAskReason(true);
    void save({ status, sendSms: silent ? false : sendSms, ...(status === "RETURNED" ? { restock } : {}) });
  }

  return (
    <AdminCard title={t.update.title}>
      <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-4 px-4 pt-5 pb-5 md:px-5">
        <Select aria-label={t.update.label} value={status} onChange={(e) => setStatus(e.target.value as OrderStatusCode)}>
          {options.map((s) => (
            <option key={s} value={s}>
              {t.statuses[s]}
            </option>
          ))}
        </Select>
        {status === "RETURNED" ? (
          <Checkbox checked={restock} onChange={(e) => setRestock(e.target.checked)} label={t.update.restock} />
        ) : null}
        {silent ? (
          <p className="text-13 text-muted">{t.update.noSms}</p>
        ) : (
          <Checkbox checked={sendSms} onChange={(e) => setSendSms(e.target.checked)} label={en.admin.orders.change.sms} />
        )}
        {error ? <Alert tone="error">{error}</Alert> : null}
        <Button type="submit" size="md" fullWidth className="rounded-md">
          {busy ? t.update.saving : t.update.save}
        </Button>
      </form>
      {askReason ? (
        <StatusDialog
          action="cancel"
          orderNos={[page.order.orderNo]}
          initialSms={sendSms}
          onClose={() => setAskReason(false)}
          onConfirm={(choice) => onSave({ status: "CANCELLED", ...choice })}
        />
      ) : null}
    </AdminCard>
  );
}
