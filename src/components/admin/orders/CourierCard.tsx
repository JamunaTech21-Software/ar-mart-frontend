"use client";

import { useRef, useState, type FormEvent } from "react";
import { Truck } from "lucide-react";
import { Alert, Button, Checkbox, CodInput, Select, TextInput, type AlertTone } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api } from "@/lib/api";
import type { AdminConsignmentCreated, AdminCourier, AdminOrderPage } from "@/lib/api/admin-types";
import { formatTaka } from "@/lib/format";
import { fieldErrors } from "@/lib/forms";
import { AdminCard } from "../AdminCard";
import { codeError, conflictOf, enterGoesTo, readCod, useCouriers } from "./couriers";

const t = en.admin.courier;

type CourierCardProps = {
  page: AdminOrderPage;
  /** The server sent the whole page back; `lines` say what happened. */
  onPage: (next: AdminOrderPage, lines: string[], tone?: AlertTone) => void;
  /** Somebody else changed the order: load it again. */
  onReload: () => Promise<void>;
};

/**
 * Courier card (PDF 14, AM-118): partner, tracking code and COD amount, then "Create consignment", which ships the
 * order. Afterwards it shows the parcel, with Edit while the order is shipped. The PDF has no tracking code field
 * and no SMS tick; both are drawn like the fields around them.
 */
export function CourierCard({ page, onPage, onReload }: CourierCardProps) {
  const { consignment: c } = page;
  const [editing, setEditing] = useState(false);
  const { couriers, error, retry } = useCouriers();
  const waitingForConfirm = !c.canCreate && page.nextStatuses.includes("CONFIRMED");

  let body;
  if (!couriers && (c.canCreate || c.canEdit || waitingForConfirm)) {
    body = error ? (
      <div className="flex flex-col items-start gap-3 px-4 py-5 md:px-5">
        <Alert tone="error">{t.loadFailed}</Alert>
        <Button variant="outline" size="sm" onClick={() => void retry()}>
          {en.account.tryAgain}
        </Button>
      </div>
    ) : (
      <p role="status" className="px-4 py-5 text-14 text-muted md:px-5">
        {en.home.loading}
      </p>
    );
  } else if (couriers && (editing || (!c.saved && (c.canCreate || waitingForConfirm)))) {
    body = (
      <ParcelForm
        page={page}
        couriers={couriers}
        mode={editing ? "edit" : "create"}
        onCancel={editing ? () => setEditing(false) : undefined}
        onPage={(next, lines, tone) => {
          setEditing(false);
          onPage(next, lines, tone);
        }}
        onReload={onReload}
      />
    );
  } else if (c.saved) {
    body = <Saved saved={c.saved} couriers={couriers} />;
  } else {
    body = (
      <div className="flex flex-col items-start gap-3 px-4 py-5 md:px-5">
        <p className="text-14 text-muted">{c.canEdit ? t.shippedWithout : t.none}</p>
        {c.canEdit ? (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            {t.add}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <AdminCard
      title={t.title}
      action={
        c.saved && c.canEdit && !editing ? (
          <button
            type="button"
            aria-label={t.editLabel}
            onClick={() => setEditing(true)}
            className="relative text-14 font-medium text-primary before:absolute before:-inset-3 hover:underline"
          >
            {t.edit}
          </button>
        ) : null
      }
    >
      {body}
    </AdminCard>
  );
}

function Saved({ saved, couriers }: { saved: NonNullable<AdminOrderPage["consignment"]["saved"]>; couriers: AdminCourier[] | null }) {
  const name = couriers?.find((x) => x.code === saved.courier)?.name ?? saved.name ?? "—";
  return (
    <dl className="grid grid-cols-[minmax(80px,auto)_minmax(0,1fr)] gap-x-4 gap-y-2.5 px-4 py-5 text-14 md:grid-cols-[150px_minmax(0,1fr)] md:px-5">
      <dt className="text-muted">{t.partnerLabel}</dt>
      <dd className="font-medium break-words text-ink">{name}</dd>
      <dt className="text-muted">{t.codeLabel}</dt>
      <dd className="font-medium break-all text-ink">{saved.trackingCode ?? t.noCode}</dd>
      <dt className="text-muted">{t.codLabel}</dt>
      <dd className="text-ink">{saved.codAmount === null ? "—" : formatTaka(saved.codAmount)}</dd>
    </dl>
  );
}

type Errors = { courier?: string; trackingCode?: string; codAmount?: string; form?: string };

type ParcelFormProps = {
  page: AdminOrderPage;
  couriers: AdminCourier[];
  mode: "create" | "edit";
  onCancel?: () => void;
  onPage: CourierCardProps["onPage"];
  onReload: () => Promise<void>;
};

function ParcelForm({ page, couriers, mode, onCancel, onPage, onReload }: ParcelFormProps) {
  const { consignment: c, order } = page;
  const saved = mode === "edit" ? c.saved : null;
  const [courier, setCourier] = useState(saved?.courier ?? "");
  const [code, setCode] = useState(saved?.trackingCode ?? "");
  const [cod, setCod] = useState(String(saved?.codAmount ?? c.codDue));
  const [sendSms, setSendSms] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const partner = couriers.find((x) => x.code === courier) ?? null;
  const locked = mode === "create" && !c.canCreate;

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (sending.current || locked) return;
    const amount = readCod(cod, c.codDue);
    const found: Errors = {
      courier: partner ? undefined : t.errors.chooseCourier,
      trackingCode: partner?.needsTrackingCode ? (codeError(code) ?? undefined) : undefined,
      codAmount: amount.error ?? undefined,
    };
    setErrors(found);
    if (found.courier || found.trackingCode || found.codAmount || !partner || amount.value === null) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const body = {
      courier: partner.code,
      ...(partner.needsTrackingCode ? { trackingCode: code.trim() } : {}),
      codAmount: amount.value,
    };
    sending.current = true;
    setBusy(true);
    const path = `/admin/orders/${encodeURIComponent(order.orderNo)}/consignment`;
    try {
      if (mode === "create") {
        const { data } = await api.post<AdminConsignmentCreated>(path, { ...body, sendSms });
        const done = t.sent(order.orderNo, partner.name);
        if (data.sms === "FAILED") onPage(data.order, [done, t.smsFailed], "warning");
        else onPage(data.order, [done]);
      } else {
        const { data } = await api.patch<AdminOrderPage>(path, body);
        onPage(data, [t.corrected]);
      }
    } catch (err) {
      const conflict = conflictOf(err);
      const byField = fieldErrors(err);
      if (conflict?.reason === "CODE_USED") setErrors({ trackingCode: conflict.message });
      else if (conflict?.reason === "COD_TOO_HIGH") setErrors({ codAmount: conflict.message });
      else if (Object.keys(byField).length > 0)
        setErrors({ courier: byField.courier, trackingCode: byField.trackingCode, codAmount: byField.codAmount, form: byField.courier || byField.trackingCode || byField.codAmount ? undefined : Object.values(byField)[0] });
      else setErrors({ form: conflict?.message ?? adminErrorMessage(err) });
      // Shipped or changed by somebody else meanwhile: the card shows how it is now.
      if (conflict && conflict.reason !== "CODE_USED" && conflict.reason !== "COD_TOO_HIGH") await onReload();
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-3 px-4 pt-5 pb-5 md:px-5">
      <Select
        aria-label={t.partner}
        value={courier}
        error={errors.courier}
        disabled={locked}
        onChange={(e) => {
          setCourier(e.target.value);
          setErrors((now) => ({ ...now, courier: undefined, trackingCode: undefined }));
        }}
      >
        <option value="">{t.choose}</option>
        {couriers.map((x) => (
          <option key={x.code} value={x.code}>
            {x.name}
          </option>
        ))}
      </Select>
      {partner?.needsTrackingCode ? (
        <TextInput
          aria-label={t.code}
          placeholder={t.codePlaceholder}
          value={code}
          error={errors.trackingCode}
          autoComplete="off"
          spellCheck={false}
          maxLength={40}
          onChange={(e) => {
            setCode(e.target.value);
            setErrors((now) => ({ ...now, trackingCode: undefined }));
          }}
          onKeyDown={enterGoesTo("[data-cod]")}
        />
      ) : null}
      <CodInput
        data-cod
        aria-label={t.cod}
        value={cod}
        error={errors.codAmount}
        disabled={locked}
        onChange={(e) => {
          setCod(e.target.value);
          setErrors((now) => ({ ...now, codAmount: undefined }));
        }}
      />
      {mode === "create" && !locked ? (
        <Checkbox checked={sendSms} onChange={(e) => setSendSms(e.target.checked)} label={en.admin.orders.change.sms} />
      ) : null}
      {errors.form ? <Alert tone="error">{errors.form}</Alert> : null}
      {mode === "create" ? (
        <>
          <Button
            type="submit"
            variant="outline"
            size="md"
            fullWidth
            disabled={locked}
            className="rounded-md"
            iconStart={<Truck size={18} strokeWidth={2} aria-hidden="true" />}
          >
            {busy ? t.creating : t.create}
          </Button>
          {locked ? <p className="text-13 text-muted">{t.confirmFirst}</p> : null}
        </>
      ) : (
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" size="sm">
            {busy ? t.saving : t.save}
          </Button>
          <Button variant="text" size="sm" disabled={busy} onClick={onCancel}>
            {t.cancel}
          </Button>
        </div>
      )}
    </form>
  );
}
