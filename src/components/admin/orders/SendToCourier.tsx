"use client";

import { useRef, useState, type FormEvent } from "react";
import { Truck } from "lucide-react";
import { Alert, Button, Checkbox, CodInput, Modal, Select, TextInput } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { ClientErrorCode, api, isApiError } from "@/lib/api";
import type { AdminConsignmentsResult, AdminOrderRow } from "@/lib/api/admin-types";
import { fieldErrors } from "@/lib/forms";
import { codeError, enterGoesTo, readCod, useCouriers } from "./couriers";

const t = en.admin.courier;
const d = t.dialog;

type RowErrors = { trackingCode?: string; codAmount?: string; row?: string };
type Line = { order: AdminOrderRow; code: string; cod: string };

type SendToCourierProps = {
  /** The ticked orders, as the list shows them. */
  orders: AdminOrderRow[];
  onClose: () => void;
  /** Some orders were sent: the list loads again. `smsFailed` holds the ones without SMS. */
  onSent: (orderNos: string[], courier: string, smsFailed: string[]) => void;
  /** Not known whether anything was sent (no answer). */
  onUnsure: (message: string) => void;
};

/**
 * "Send to courier" of the green bar (PDF 13, AM-118): one partner, and per order the code of the parcel and the
 * COD amount. A barcode scanner ends each code with Enter, which jumps to the next order. Orders that could not be
 * sent stay in the list with their message.
 */
export function SendToCourier({ orders, onClose, onSent, onUnsure }: SendToCourierProps) {
  const ready = orders.filter((o) => o.canSendToCourier);
  const notReady = orders.filter((o) => !o.canSendToCourier);
  const { couriers, error: loadError, retry } = useCouriers();
  const [courier, setCourier] = useState("");
  const [sendSms, setSendSms] = useState(true);
  const [lines, setLines] = useState<Line[]>(() => ready.map((order) => ({ order, code: "", cod: String(order.codDue) })));
  const [errors, setErrors] = useState<Record<string, RowErrors>>({});
  const [courierError, setCourierError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [stillOpen, setStillOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const partner = couriers?.find((x) => x.code === courier) ?? null;


  function change(i: number, patch: Partial<Line>, field: keyof RowErrors) {
    setLines((now) => now.map((l, j) => (j === i ? { ...l, ...patch } : l)));
    const no = lines[i].order.orderNo;
    setErrors((now) => ({ ...now, [no]: { ...now[no], [field]: undefined, row: undefined } }));
  }

  function focusFirstError() {
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  }

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (sending.current || lines.length === 0) return;
    setFormError(null);
    if (!partner) {
      setCourierError(t.errors.chooseCourier);
      return focusFirstError();
    }
    // Checked here first, so the scanner's mistakes show at once and nothing is sent half.
    const found: Record<string, RowErrors> = {};
    const codes = new Map<string, string>();
    const orderLines = lines.map((l) => {
      const no = l.order.orderNo;
      const amount = readCod(l.cod, l.order.codDue);
      let codeProblem = partner.needsTrackingCode ? codeError(l.code) : null;
      const key = l.code.trim().toUpperCase();
      if (!codeProblem && partner.needsTrackingCode) {
        if (codes.has(key)) codeProblem = t.errors.codeTwice;
        else codes.set(key, no);
      }
      if (codeProblem || amount.error) found[no] = { trackingCode: codeProblem ?? undefined, codAmount: amount.error ?? undefined };
      return { orderNo: no, ...(partner.needsTrackingCode ? { trackingCode: l.code.trim() } : {}), codAmount: amount.value ?? 0 };
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return focusFirstError();

    sending.current = true;
    setBusy(true);
    try {
      const { data } = await api.post<AdminConsignmentsResult>("/admin/orders/consignments", {
        courier: partner.code,
        sendSms,
        orders: orderLines,
      });
      if (data.done.length > 0) onSent(data.done, partner.name, data.smsFailed);
      if (data.failed.length === 0) return onClose();
      const left: Record<string, RowErrors> = {};
      for (const f of data.failed) {
        left[f.orderNo] =
          f.reason === "CODE_USED" ? { trackingCode: f.message } : f.reason === "COD_TOO_HIGH" ? { codAmount: f.message } : { row: f.message };
      }
      setLines((now) => now.filter((l) => left[l.order.orderNo]));
      setErrors(left);
      setStillOpen(true);
      focusFirstError();
    } catch (err) {
      if (isApiError(err) && (err.isNetwork || err.status >= 500 || err.code === ClientErrorCode.TIMEOUT)) {
        onUnsure(adminErrorMessage(err));
        return onClose();
      }
      // 400: the field is named, e.g. orders.3.trackingCode; nothing was sent.
      const byPath = fieldErrors(err);
      const rows: Record<string, RowErrors> = {};
      let other: string | null = null;
      for (const [path, message] of Object.entries(byPath)) {
        const m = /^orders\.(\d+)\.(\w+)$/.exec(path);
        const line = m ? lines[Number(m[1])] : undefined;
        if (!m || !line) {
          if (path === "courier") setCourierError(message);
          else other ??= message;
          continue;
        }
        const field = m[2] === "trackingCode" || m[2] === "codAmount" ? m[2] : "row";
        rows[line.order.orderNo] = { ...rows[line.order.orderNo], [field]: message };
      }
      setErrors(rows);
      if (Object.keys(byPath).length === 0 || other) setFormError(other ?? adminErrorMessage(err));
      focusFirstError();
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return (
    <Modal title={d.title(lines.length || ready.length)} onClose={onClose} busy={busy} wide>
      {lines.length === 0 && !stillOpen ? (
        <div className="flex flex-col gap-4">
          <Alert tone="warning">{d.noneReady}</Alert>
          {notReady.length > 0 ? <p className="text-14 text-muted">{d.notReady(notReadyList(notReady))}</p> : null}
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={onClose}>
              {t.cancel}
            </Button>
          </div>
        </div>
      ) : (
        <form ref={formRef} onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-4">
          <p className="text-15 text-ink">{d.text}</p>
          {stillOpen ? <Alert tone="warning">{d.stillOpen}</Alert> : null}
          {notReady.length > 0 && !stillOpen ? <Alert tone="info">{d.notReady(notReadyList(notReady))}</Alert> : null}
          {loadError ? (
            <div className="flex flex-wrap items-center gap-3">
              <Alert tone="error" className="flex-1">
                {t.loadFailed}
              </Alert>
              <Button variant="outline" size="sm" onClick={() => void retry()}>
                {en.account.tryAgain}
              </Button>
            </div>
          ) : (
            <Select
              label={t.partner}
              value={courier}
              error={courierError}
              disabled={!couriers}
              onChange={(e) => {
                setCourier(e.target.value);
                setCourierError(null);
                setErrors({});
              }}
            >
              <option value="">{couriers ? t.choose : en.home.loading}</option>
              {couriers?.map((x) => (
                <option key={x.code} value={x.code}>
                  {x.name}
                </option>
              ))}
            </Select>
          )}

          <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
            {lines.map((l, i) => {
              const no = l.order.orderNo;
              const e = errors[no] ?? {};
              return (
                <li key={no} className="flex flex-col gap-3 p-3 md:flex-row md:flex-wrap md:items-start">
                  <div className="min-w-0 md:w-[150px] md:shrink-0 md:pt-2.5">
                    <p className="font-sans text-15 font-semibold text-ink">#{no}</p>
                    <p className="truncate text-13 text-muted">{l.order.name}</p>
                  </div>
                  {partner?.needsTrackingCode ? (
                    <TextInput
                      data-code={i}
                      aria-label={t.codeOf(no)}
                      placeholder={t.codePlaceholder}
                      value={l.code}
                      error={e.trackingCode}
                      autoComplete="off"
                      spellCheck={false}
                      maxLength={40}
                      className="min-w-0 md:flex-1"
                      onChange={(ev) => change(i, { code: ev.target.value }, "trackingCode")}
                      onKeyDown={enterGoesTo(`[data-code="${i + 1}"]`, 'button[type="submit"]')}
                    />
                  ) : null}
                  <CodInput
                    aria-label={t.codOf(no)}
                    value={l.cod}
                    error={e.codAmount}
                    className={partner?.needsTrackingCode ? "md:w-[170px] md:shrink-0" : "md:flex-1"}
                    onChange={(ev) => change(i, { cod: ev.target.value }, "codAmount")}
                  />
                  {e.row ? <p className="w-full text-13 text-error">{e.row}</p> : null}
                </li>
              );
            })}
          </ul>

          <Checkbox checked={sendSms} onChange={(e) => setSendSms(e.target.checked)} label={en.admin.orders.change.sms} />
          {formError ? <Alert tone="error">{formError}</Alert> : null}
          <div className="flex flex-wrap justify-end gap-2.5">
            <Button variant="text" size="sm" disabled={busy} onClick={onClose}>
              {t.cancel}
            </Button>
            <Button type="submit" size="sm" iconStart={<Truck size={16} strokeWidth={2} aria-hidden="true" />}>
              {busy ? d.sending : d.send(lines.length)}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

const statuses = en.admin.order.statuses;
const notReadyList = (rows: AdminOrderRow[]) => rows.map((r) => `${r.orderNo} (${statuses[r.status]})`).join(", ");
