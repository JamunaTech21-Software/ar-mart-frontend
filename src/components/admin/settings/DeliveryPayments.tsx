"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Pencil, Plus } from "lucide-react";
import { Alert, Button, Modal, MoneyInput, TextInput, Toggle } from "@/components/ui";
import { en } from "@/i18n/en";
import { refreshShop } from "@/lib/actions/refresh-shop";
import { adminErrorMessage } from "@/lib/admin-session";
import { api } from "@/lib/api";
import type { AdminDeliveryPayments, AdminDeliveryZone, AdminPaymentMethod, AdminZoneSaved } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/format";
import { fieldErrors, focusFirstError } from "@/lib/forms";
import { showSuccess } from "@/lib/notice";
import { AdminCard } from "../AdminCard";
import { useLeaveGuard } from "../LeaveGuard";
import { ZoneForm } from "./ZoneForm";

const t = en.admin.deliveryTab;
const refresh = () => void refreshShop().catch(() => undefined);

type Values = { freeDeliveryOver: string; minimumOrder: string; unpaidOrderMinutes: number; methods: AdminPaymentMethod[] };
type Errors = { freeDeliveryOver?: string; minimumOrder?: string; methods?: string; method?: Record<number, string> };

const valuesOf = (s: AdminDeliveryPayments): Values => ({
  freeDeliveryOver: s.freeDeliveryOver === null ? "" : String(s.freeDeliveryOver),
  minimumOrder: String(s.minimumOrder),
  unpaidOrderMinutes: s.unpaidOrderMinutes,
  methods: s.methods,
});
const isMoney = (v: string) => /^\d+(\.\d{1,2})?$/.test(v.trim());
/** The zone dialog has its own form, so the fields below join this one by its id. */
const FORM_ID = "delivery-payments";
const focusError = (area: HTMLElement | null) =>
  requestAnimationFrame(() => area?.querySelector<HTMLElement>('[aria-invalid="true"], [data-error]')?.focus());

/** Settings › Delivery & payments (PDF 21, AM-144). */
export function DeliveryPayments() {
  const [saved, setSaved] = useState<AdminDeliveryPayments | null>(null);
  const [values, setValues] = useState<Values | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [configuring, setConfiguring] = useState<number | null>(null);
  const areaRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<AdminDeliveryPayments>("/admin/settings/delivery-payments");
      setSaved(data);
      setValues(valuesOf(data));
      setErrors({});
      setSaveError(null);
      setFailed(null);
    } catch (err) {
      setFailed(adminErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    // The state changes only after the answer.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const dirty = useMemo(() => Boolean(saved && values && JSON.stringify(values) !== JSON.stringify(valuesOf(saved))), [saved, values]);
  const { question } = useLeaveGuard(dirty);

  function change(next: Partial<Values>, field?: "freeDeliveryOver" | "minimumOrder") {
    setValues((v) => (v ? { ...v, ...next } : v));
    if (field) setErrors((e) => ({ ...e, [field]: undefined }));
    setSaveError(null);
  }
  function changeMethod(i: number, next: Partial<AdminPaymentMethod>) {
    setValues((v) => (v ? { ...v, methods: v.methods.map((m, j) => (j === i ? { ...m, ...next } : m)) } : v));
    setErrors((e) => ({ ...e, methods: undefined, method: { ...e.method, [i]: "" } }));
    setSaveError(null);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!values || busy) return;
    const found: Errors = {
      freeDeliveryOver: !values.freeDeliveryOver.trim() || isMoney(values.freeDeliveryOver) ? undefined : t.errors.money,
      minimumOrder: isMoney(values.minimumOrder) ? undefined : t.errors.money,
    };
    setErrors(found);
    if (found.freeDeliveryOver || found.minimumOrder) return void focusError(areaRef.current);
    setBusy(true);
    setSaveError(null);
    try {
      const { data } = await api.put<AdminDeliveryPayments>("/admin/settings/delivery-payments", {
        freeDeliveryOver: values.freeDeliveryOver.trim() ? Number(values.freeDeliveryOver) : null,
        minimumOrder: Number(values.minimumOrder),
        unpaidOrderMinutes: values.unpaidOrderMinutes,
        methods: values.methods.map(({ method, isEnabled, nameBn, nameEn, descriptionBn, descriptionEn }) => ({
          method,
          isEnabled,
          nameBn,
          nameEn,
          descriptionBn,
          descriptionEn,
        })),
      });
      setSaved(data);
      setValues(valuesOf(data));
      showSuccess(t.saved);
      refresh();
    } catch (err) {
      const byField = fieldErrors(err);
      const mine: Errors = { method: {} };
      for (const [path, message] of Object.entries(byField)) {
        const m = /^methods\.(\d+)/.exec(path);
        if (m) mine.method![Number(m[1])] = message;
        else if (path === "methods") mine.methods = message;
        else if (path === "freeDeliveryOver" || path === "minimumOrder") mine[path] = message;
        else if (path === "unpaidOrderMinutes") mine.method![values.methods.findIndex((x) => x.method === "CARD")] = message;
      }
      if (Object.keys(byField).length > 0) {
        setErrors(mine);
        focusError(areaRef.current);
      } else setSaveError(adminErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function discard() {
    if (!saved) return;
    setValues(valuesOf(saved));
    setErrors({});
    setSaveError(null);
    showSuccess(t.discarded);
    void load();
  }

  return (
    <div className="flex flex-col gap-5 xl:gap-[30px]">
      {failed ? (
        <div className="rounded-card border border-border bg-white p-4 md:p-5">
          <Alert tone="error">{failed}</Alert>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
            {en.account.tryAgain}
          </Button>
        </div>
      ) : null}
      <form id={FORM_ID} onSubmit={submit} noValidate aria-busy={busy} hidden />
      <div ref={areaRef} className="flex flex-col gap-5 xl:gap-[30px]">
        <Zones>
          {values ? (
            <div className="grid gap-4 border-t border-border px-4 pt-5 pb-6 md:grid-cols-2 md:gap-[23px] md:px-[27px] md:pt-[27px] md:pb-[27px]">
              <MoneyInput
                label={t.freeOver}
                form={FORM_ID}
                inputMode="decimal"
                value={values.freeDeliveryOver}
                onChange={(e) => change({ freeDeliveryOver: e.target.value }, "freeDeliveryOver")}
                hint={t.freeOverHint}
                error={errors.freeDeliveryOver}
                className="[&_input]:text-16"
              />
              <MoneyInput
                label={t.minimumOrder}
                form={FORM_ID}
                inputMode="decimal"
                value={values.minimumOrder}
                onChange={(e) => change({ minimumOrder: e.target.value }, "minimumOrder")}
                error={errors.minimumOrder}
                className="[&_input]:text-16"
              />
            </div>
          ) : null}
        </Zones>

        <AdminCard title={t.methods}>
          {!values ? (
            failed ? null : (
              <p role="status" className="py-10 text-center text-15 text-muted">
                {en.home.loading}
              </p>
            )
          ) : (
            <div className="flex flex-col gap-4 p-4 md:p-[27px] md:pt-[29px]">
              {errors.methods ? <Alert tone="error">{errors.methods}</Alert> : null}
              <ul aria-label={t.methods} className="flex flex-col gap-4">
                {values.methods.map((m, i) => (
                  <MethodRow
                    key={m.method}
                    method={m}
                    error={errors.method?.[i] || undefined}
                    onToggle={(isEnabled) => changeMethod(i, { isEnabled })}
                    onConfigure={() => setConfiguring(i)}
                  />
                ))}
              </ul>
            </div>
          )}
        </AdminCard>

        {saveError ? <Alert tone="error">{saveError}</Alert> : null}
        {values ? (
          <div className="flex flex-col-reverse gap-2.5 md:flex-row md:items-center md:justify-end md:gap-6">
            <Button variant="text" onClick={discard} disabled={busy || !dirty}>
              {t.discard}
            </Button>
            <Button type="submit" form={FORM_ID} aria-busy={busy} disabled={busy} className="md:min-w-[184px]">
              {busy ? t.saving : t.save}
            </Button>
          </div>
        ) : null}
      </div>
      {values && configuring !== null ? (
        <MethodDialog
          method={values.methods[configuring]}
          minutes={values.unpaidOrderMinutes}
          onClose={() => setConfiguring(null)}
          onDone={(next, unpaidOrderMinutes) => {
            changeMethod(configuring, next);
            change({ unpaidOrderMinutes });
            setConfiguring(null);
          }}
        />
      ) : null}
      {question}
    </div>
  );
}

function MethodRow({
  method: m,
  error,
  onToggle,
  onConfigure,
}: {
  method: AdminPaymentMethod;
  error?: string;
  onToggle: (on: boolean) => void;
  onConfigure: () => void;
}) {
  const locked = !m.ready && !m.isEnabled;
  return (
    <li
      data-error={error ? "" : undefined}
      tabIndex={error ? -1 : undefined}
      className={cn("rounded-lg border bg-white px-3.5 py-3.5 md:px-[23px] md:py-[19px]", error ? "border-error" : "border-border")}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 md:flex-nowrap">
        <span className="inline-flex h-[42px] w-[78px] shrink-0 items-center justify-center rounded-md border border-border bg-white font-display text-15 font-bold text-ink md:h-[52px] md:w-[90px] md:text-18">
          {t.badges[m.method]}
        </span>
        <div className="min-w-0 flex-1 basis-[160px]">
          <p className="text-16 leading-6 font-bold break-words text-ink md:text-18">{m.nameEn}</p>
          <p className="text-14 break-words text-muted md:text-16">{m.descriptionEn}</p>
          {locked && m.notReadyReason ? <p className="mt-1 text-13 text-muted">{t.notReady(m.notReadyReason)}</p> : null}
          {m.isEnabled && !m.ready && m.notReadyReason ? <p className="mt-1 text-13 font-medium text-warning-text">{t.onNotReady(m.notReadyReason)}</p> : null}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-5 md:gap-[34px]">
          <button
            type="button"
            aria-label={t.configureOf(m.nameEn)}
            onClick={onConfigure}
            className="relative text-15 font-semibold text-ink before:absolute before:-inset-x-2 before:-inset-y-3 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:text-16"
          >
            {t.configure}
          </button>
          <Toggle
            checked={m.isEnabled}
            disabled={locked}
            onCheckedChange={onToggle}
            label={<span className="sr-only">{t.useMethod(m.nameEn)}</span>}
            title={locked && m.notReadyReason ? m.notReadyReason : undefined}
            className={cn("relative before:absolute before:-inset-x-1 before:-inset-y-[11px]", locked && "opacity-50")}
          />
        </div>
      </div>
      {error ? <p className="mt-2 text-13 text-error">{error}</p> : null}
    </li>
  );
}

function MethodDialog({
  method,
  minutes,
  onClose,
  onDone,
}: {
  method: AdminPaymentMethod;
  minutes: number;
  onClose: () => void;
  onDone: (next: Pick<AdminPaymentMethod, "nameBn" | "nameEn" | "descriptionBn" | "descriptionEn">, minutes: number) => void;
}) {
  const m = t.method;
  const [v, setV] = useState({
    nameBn: method.nameBn,
    nameEn: method.nameEn,
    descriptionBn: method.descriptionBn,
    descriptionEn: method.descriptionEn,
    minutes: String(minutes),
  });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof v, string>>>({});
  const set = (k: keyof typeof v, value: string) => {
    setV((x) => ({ ...x, [k]: value }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  function done(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    e.stopPropagation();
    const form = e.currentTarget;
    const need = (s: string) => (s.trim() ? undefined : m.errors.required);
    const n = Number(v.minutes);
    const found = {
      nameBn: need(v.nameBn),
      nameEn: need(v.nameEn),
      descriptionBn: need(v.descriptionBn),
      descriptionEn: need(v.descriptionEn),
      minutes: method.method === "CARD" && !(/^\d+$/.test(v.minutes.trim()) && n >= 10 && n <= 1440) ? m.errors.minutes : undefined,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return focusFirstError(form);
    onDone(
      { nameBn: v.nameBn.trim(), nameEn: v.nameEn.trim(), descriptionBn: v.descriptionBn.trim(), descriptionEn: v.descriptionEn.trim() },
      method.method === "CARD" ? n : minutes,
    );
  }
  return (
    <Modal title={m.title(method.nameEn)} onClose={onClose}>
      <form onSubmit={done} noValidate className="flex flex-col gap-4">
        <TextInput label={m.nameBn} lang="bn" required maxLength={60} value={v.nameBn} onChange={(e) => set("nameBn", e.target.value)} error={errors.nameBn} />
        <TextInput label={m.nameEn} required maxLength={60} value={v.nameEn} onChange={(e) => set("nameEn", e.target.value)} error={errors.nameEn} />
        <TextInput
          label={m.descriptionBn}
          lang="bn"
          required
          maxLength={160}
          value={v.descriptionBn}
          onChange={(e) => set("descriptionBn", e.target.value)}
          error={errors.descriptionBn}
        />
        <TextInput
          label={m.descriptionEn}
          required
          maxLength={160}
          value={v.descriptionEn}
          onChange={(e) => set("descriptionEn", e.target.value)}
          error={errors.descriptionEn}
        />
        {method.method === "CARD" ? (
          <TextInput
            label={`${m.unpaidMinutes} (${m.minutes})`}
            inputMode="numeric"
            autoComplete="off"
            value={v.minutes}
            onChange={(e) => set("minutes", e.target.value)}
            hint={m.unpaidHint}
            error={errors.minutes}
          />
        ) : null}
        <p className="text-13 text-muted">{m.doneHint}</p>
        <div className="flex flex-col-reverse gap-2.5 md:flex-row md:justify-end">
          <Button variant="text" onClick={onClose}>
            {m.cancel}
          </Button>
          <Button type="submit">{m.done}</Button>
        </div>
      </form>
    </Modal>
  );
}

const zoneColumns = "md:grid md:items-center md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_76px_minmax(0,0.75fr)_64px_52px] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.85fr)_90px_minmax(0,0.75fr)_minmax(0,0.6fr)_70px]";

/** Delivery zones card; the free delivery and minimum order fields sit at its bottom (PDF 21). */
function Zones({ children }: { children: React.ReactNode }) {
  const [zones, setZones] = useState<AdminDeliveryZone[] | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminDeliveryZone | "new" | null>(null);
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<AdminDeliveryZone[]>("/admin/delivery-zones");
      setZones(data);
      setFailed(null);
    } catch (err) {
      setFailed(adminErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function toggle(z: AdminDeliveryZone, isActive: boolean) {
    if (busyId !== null) return;
    setBusyId(z.id);
    setToggleError(null);
    setZones((list) => list?.map((x) => (x.id === z.id ? { ...x, isActive } : x)) ?? null);
    try {
      await api.patch(`/admin/delivery-zones/${z.id}`, { isActive });
      showSuccess(isActive ? t.zoneOn(z.nameEn) : t.zoneOff(z.nameEn));
      refresh();
    } catch (err) {
      setZones((list) => list?.map((x) => (x.id === z.id ? { ...x, isActive: z.isActive } : x)) ?? null);
      setToggleError(adminErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  function savedZone(zone: AdminZoneSaved, created: boolean) {
    const before = zones ?? [];
    const placeName = (kind: "district" | "thana", id: number) => (kind === "district" ? zone.districts : zone.thanas).find((p) => p.id === id)?.nameEn ?? "";
    const moves = zone.moved.map((m) => t.zone.moved(placeName(m.kind, m.id), before.find((z) => z.id === m.fromZoneId)?.nameEn ?? ""));
    setEditing(null);
    showSuccess([created ? t.zone.created(zone.nameEn) : t.zone.saved(zone.nameEn), ...moves].join(". "));
    refresh();
    void load();
  }

  const c = t.columns;
  const head = "text-12 font-semibold tracking-[0.06em] text-muted uppercase md:text-13";
  return (
    <AdminCard
      title={t.zones}
      action={
        <Button
          variant="outline"
          size="sm"
          iconStart={<Plus size={16} strokeWidth={2.25} aria-hidden="true" />}
          onClick={() => setEditing("new")}
          disabled={!zones || zones.length >= 20}
        >
          {t.addZone}
        </Button>
      }
    >
      {failed ? (
        <div className="p-4 md:p-5">
          <Alert tone="error">{failed}</Alert>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
            {en.account.tryAgain}
          </Button>
        </div>
      ) : !zones ? (
        <p role="status" className="py-10 text-center text-15 text-muted">
          {en.home.loading}
        </p>
      ) : (
        <>
          {toggleError ? (
            <div className="px-4 pt-4 md:px-5">
              <Alert tone="error">{toggleError}</Alert>
            </div>
          ) : null}
          {zones.length === 0 ? <p className="px-4 py-10 text-center text-15 text-muted">{t.noZones}</p> : null}
          <div role="table" aria-label={t.zones}>
            <div role="rowgroup" className="max-md:sr-only">
              <div role="row" className={cn(zoneColumns, "h-[58px] gap-x-3 border-b border-border bg-sand px-4 md:px-[23px]", head)}>
                <span role="columnheader">{c.zone}</span>
                <span role="columnheader">{c.covers}</span>
                <span role="columnheader" className="md:text-right">
                  {c.charge}
                </span>
                <span role="columnheader" className="md:pl-5">
                  {c.time}
                </span>
                <span role="columnheader">{c.active}</span>
                <span role="columnheader">
                  <span className="sr-only">{c.edit}</span>
                </span>
              </div>
            </div>
            <div role="rowgroup">
              {zones.map((z) => (
                <div
                  role="row"
                  key={z.id}
                  className={cn(
                    zoneColumns,
                    "grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-b border-border px-4 py-3.5 last:border-b-0 md:min-h-[80px] md:px-[23px] md:py-3",
                  )}
                >
                  <div role="cell" className="min-w-0 text-16 font-bold break-words text-ink md:text-16">
                    {z.nameEn}
                    {z.isDefault ? <span className="ml-1.5 text-12 font-semibold text-muted uppercase">· {t.defaultZone}</span> : null}
                  </div>
                  <div role="cell" className="col-span-full row-start-2 min-w-0 text-14 break-words text-muted md:col-auto md:row-auto md:text-16">
                    {z.coversEn}
                    <span className="md:hidden">
                      {" "}
                      · <span className="text-ink">{z.etaEn}</span>
                    </span>
                  </div>
                  <div role="cell" className="col-start-2 row-start-1 text-right font-display text-16 font-semibold text-ink md:col-auto md:row-auto md:text-18">
                    {formatTaka(z.charge)}
                  </div>
                  <div role="cell" className="text-16 text-ink max-md:sr-only md:pl-5">
                    {z.etaEn}
                  </div>
                  <div role="cell" className="row-start-3 flex items-center md:row-auto">
                    <Toggle
                      checked={z.isDefault || z.isActive}
                      disabled={z.isDefault}
                      aria-busy={busyId === z.id}
                      onCheckedChange={(on) => void toggle(z, on)}
                      label={<span className="sr-only">{t.activeFor(z.nameEn)}</span>}
                      title={z.isDefault ? t.defaultLocked : undefined}
                      className="relative before:absolute before:-inset-x-1 before:-inset-y-[11px]"
                    />
                  </div>
                  <div role="cell" className="col-start-2 row-start-3 justify-self-end md:col-auto md:row-auto md:justify-self-start">
                    <button
                      type="button"
                      aria-label={t.edit(z.nameEn)}
                      onClick={() => setEditing(z)}
                      className="relative inline-flex size-[44px] items-center justify-center rounded-md border border-border bg-white text-ink hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Pencil size={16} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
      {children}
      {editing ? <ZoneForm zone={editing === "new" ? null : editing} zones={zones ?? []} onSaved={savedZone} onClose={() => setEditing(null)} /> : null}
    </AdminCard>
  );
}
