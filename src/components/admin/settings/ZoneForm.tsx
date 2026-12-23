"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Search, X } from "lucide-react";
import { Alert, Button, Checkbox, Modal, MoneyInput, Select, TextInput, Toggle } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api } from "@/lib/api";
import type { AdminDeliveryZone, AdminZonePlace, AdminZoneSaved } from "@/lib/api/admin-types";
import type { Place } from "@/lib/api/address-types";
import { cn } from "@/lib/cn";
import { fieldErrors, focusFirstError } from "@/lib/forms";

const t = en.admin.deliveryTab.zone;

type Thana = AdminZonePlace & { districtId: number };
type Values = {
  nameBn: string;
  nameEn: string;
  coversBn: string;
  coversEn: string;
  charge: string;
  etaBn: string;
  etaEn: string;
  etaDays: string;
  isActive: boolean;
  districts: AdminZonePlace[];
  thanas: Thana[];
};
type Name = "nameBn" | "nameEn" | "coversBn" | "coversEn" | "charge" | "etaBn" | "etaEn" | "etaDays" | "districtIds" | "thanaIds" | "isActive";
type Errors = Partial<Record<Name, string>>;

const EMPTY: Values = {
  nameBn: "",
  nameEn: "",
  coversBn: "",
  coversEn: "",
  charge: "",
  etaBn: "",
  etaEn: "",
  etaDays: "",
  isActive: true,
  districts: [],
  thanas: [],
};

const valuesOf = (z: AdminDeliveryZone): Values => ({
  nameBn: z.nameBn,
  nameEn: z.nameEn,
  coversBn: z.coversBn,
  coversEn: z.coversEn,
  charge: String(z.charge),
  etaBn: z.etaBn,
  etaEn: z.etaEn,
  etaDays: String(z.etaDays),
  isActive: z.isActive,
  districts: z.districts,
  thanas: z.thanas,
});

const bodyOf = (v: Values) => ({
  nameBn: v.nameBn.trim(),
  nameEn: v.nameEn.trim(),
  coversBn: v.coversBn.trim(),
  coversEn: v.coversEn.trim(),
  charge: Number(v.charge),
  etaBn: v.etaBn.trim(),
  etaEn: v.etaEn.trim(),
  etaDays: Number(v.etaDays),
  isActive: v.isActive,
  districtIds: v.districts.map((d) => d.id).sort((a, b) => a - b),
  thanaIds: v.thanas.map((x) => x.id).sort((a, b) => a - b),
});

/** All 64 districts, loaded once. */
let districtList: Promise<Place[]> | null = null;
function loadDistricts() {
  districtList ??= api.get<Place[]>("/locations/districts").then(
    ({ data }) => [...data].sort((a, b) => a.nameEn.localeCompare(b.nameEn)),
    (err: unknown) => {
      districtList = null;
      throw err;
    },
  );
  return districtList;
}

type ZoneFormProps = {
  /** null: a new zone. */
  zone: AdminDeliveryZone | null;
  /** Every zone, to say where a place is now. */
  zones: AdminDeliveryZone[];
  onSaved: (zone: AdminZoneSaved, created: boolean) => void;
  onClose: () => void;
};

/** Zone form (not drawn in PDF 21): a dialog from the UI kit, opened by the pencil and "Add zone". */
export function ZoneForm({ zone, zones, onSaved, onClose }: ZoneFormProps) {
  const [values, setValues] = useState<Values>(() => (zone ? valuesOf(zone) : EMPTY));
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function change(next: Partial<Values>, field?: Name) {
    setValues((v) => ({ ...v, ...next }));
    if (field) setErrors((e) => ({ ...e, [field]: undefined }));
    setFailure(null);
  }

  /** Where a place is now, when that is another zone. */
  function otherZone(kind: "district" | "thana", id: number): string | null {
    const other = zones.find((z) => z.id !== zone?.id && (kind === "district" ? z.districts : z.thanas).some((p) => p.id === id));
    return other ? other.nameEn : null;
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const v = values;
    const need = (s: string) => (s.trim() ? undefined : t.errors.required);
    const found: Errors = {
      nameBn: need(v.nameBn),
      nameEn: need(v.nameEn),
      coversBn: need(v.coversBn),
      coversEn: need(v.coversEn),
      charge: /^\d+(\.\d{1,2})?$/.test(v.charge.trim()) && Number(v.charge) <= 5000 ? undefined : t.errors.money,
      etaBn: need(v.etaBn),
      etaEn: need(v.etaEn),
      etaDays: /^\d+$/.test(v.etaDays.trim()) && Number(v.etaDays) >= 1 && Number(v.etaDays) <= 30 ? undefined : t.errors.days,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return focusFirstError(form);

    const body: Record<string, unknown> = bodyOf(v);
    let send = body;
    if (zone) {
      const before: Record<string, unknown> = bodyOf(valuesOf(zone));
      send = Object.fromEntries(Object.entries(body).filter(([k, x]) => JSON.stringify(x) !== JSON.stringify(before[k])));
      if (Object.keys(send).length === 0) return onClose();
    }
    setBusy(true);
    setFailure(null);
    try {
      const { data } = zone
        ? await api.patch<AdminZoneSaved>(`/admin/delivery-zones/${zone.id}`, send)
        : await api.post<AdminZoneSaved>("/admin/delivery-zones", send);
      onSaved(data, !zone);
    } catch (err) {
      setBusy(false);
      const byField = fieldErrors(err);
      const mine: Errors = {};
      for (const [path, message] of Object.entries(byField)) {
        const key = path.split(".")[0] as Name;
        mine[key] ??= message;
      }
      if (Object.keys(mine).length > 0) {
        setErrors(mine);
        return focusFirstError(form);
      }
      setFailure(adminErrorMessage(err));
    }
  }

  const optionalLocked = zone?.isDefault ?? false;

  return (
    <Modal title={zone ? t.editTitle(zone.nameEn) : t.newTitle} onClose={onClose} busy={busy} wide>
      <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-4">
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput label={t.nameBn} lang="bn" required maxLength={80} value={values.nameBn} onChange={(e) => change({ nameBn: e.target.value }, "nameBn")} error={errors.nameBn} />
          <TextInput label={t.nameEn} required maxLength={80} value={values.nameEn} onChange={(e) => change({ nameEn: e.target.value }, "nameEn")} error={errors.nameEn} />
          <TextInput
            label={t.coversBn}
            lang="bn"
            required
            maxLength={160}
            value={values.coversBn}
            onChange={(e) => change({ coversBn: e.target.value }, "coversBn")}
            error={errors.coversBn}
          />
          <TextInput
            label={t.coversEn}
            required
            maxLength={160}
            value={values.coversEn}
            onChange={(e) => change({ coversEn: e.target.value }, "coversEn")}
            hint={t.coversHint}
            error={errors.coversEn}
          />
          <TextInput label={t.etaBn} lang="bn" required maxLength={60} value={values.etaBn} onChange={(e) => change({ etaBn: e.target.value }, "etaBn")} error={errors.etaBn} />
          <TextInput
            label={t.etaEn}
            required
            maxLength={60}
            value={values.etaEn}
            onChange={(e) => change({ etaEn: e.target.value }, "etaEn")}
            hint={t.etaHint}
            error={errors.etaEn}
          />
          <MoneyInput label={t.charge} required value={values.charge} onChange={(e) => change({ charge: e.target.value }, "charge")} error={errors.charge} />
          <TextInput
            label={t.etaDays}
            required
            inputMode="numeric"
            autoComplete="off"
            value={values.etaDays}
            onChange={(e) => change({ etaDays: e.target.value }, "etaDays")}
            hint={t.etaDaysHint}
            error={errors.etaDays}
          />
        </div>

        <fieldset className="flex flex-col gap-4 rounded-md border border-border p-3.5 md:p-4">
          <legend className="px-1 text-15 font-semibold text-ink">{t.places}</legend>
          <p className="-mt-2 text-13 text-muted">
            {t.placesHint}
            {zone?.isDefault ? ` ${t.defaultPlaces}` : ""}
          </p>
          <DistrictChoice
            chosen={values.districts}
            onChange={(districts) => change({ districts }, "districtIds")}
            otherZone={(id) => otherZone("district", id)}
            error={errors.districtIds}
          />
          <ThanaChoice chosen={values.thanas} onChange={(thanas) => change({ thanas }, "thanaIds")} otherZone={(id) => otherZone("thana", id)} error={errors.thanaIds} />
        </fieldset>

        {zone ? (
          <div>
            <Toggle
              checked={optionalLocked ? true : values.isActive}
              disabled={optionalLocked}
              onCheckedChange={(isActive) => change({ isActive }, "isActive")}
              label={t.active}
            />
            {optionalLocked ? <p className="mt-1 text-13 text-muted">{en.admin.deliveryTab.defaultLocked}</p> : null}
            {errors.isActive ? <p className="mt-1 text-13 text-error">{errors.isActive}</p> : null}
          </div>
        ) : null}
        {failure ? <Alert tone="error">{failure}</Alert> : null}
        <div className="flex flex-col-reverse gap-2.5 md:flex-row md:justify-end">
          <Button variant="text" onClick={onClose} disabled={busy}>
            {t.cancel}
          </Button>
          <Button type="submit" aria-busy={busy} disabled={busy}>
            {busy ? t.saving : zone ? t.save : t.create}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function Chips<T extends AdminZonePlace>({ chosen, onRemove }: { chosen: T[]; onRemove: (p: T) => void }) {
  if (chosen.length === 0) return <p className="text-13 text-muted">{t.noneChosen}</p>;
  return (
    <ul className="flex flex-wrap gap-2">
      {chosen.map((p) => (
        <li key={p.id} className="inline-flex items-center gap-1 rounded-pill bg-green-50 py-1 pr-1 pl-3 text-13 font-medium text-green-800">
          {p.nameEn}
          <button
            type="button"
            aria-label={t.removePlace(p.nameEn)}
            onClick={() => onRemove(p)}
            className="inline-flex size-6 items-center justify-center rounded-pill hover:bg-green-100 focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X size={13} strokeWidth={2.25} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}

type ChoiceProps<T> = { chosen: T[]; onChange: (next: T[]) => void; otherZone: (id: number) => string | null; error?: string };

function useDistricts() {
  const [list, setList] = useState<Place[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    loadDistricts().then(
      (l) => current && setList(l),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [attempt]);
  return {
    list,
    failed,
    retry: () => {
      setFailed(false);
      setAttempt((n) => n + 1);
    },
  };
}

function LoadProblem({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Alert tone="error" className="flex-1">
        {t.loadFailed}
      </Alert>
      <Button variant="outline" size="sm" onClick={onRetry}>
        {en.account.tryAgain}
      </Button>
    </div>
  );
}

function DistrictChoice({ chosen, onChange, otherZone, error }: ChoiceProps<AdminZonePlace>) {
  const { list, failed, retry } = useDistricts();
  const [q, setQ] = useState("");
  const ids = new Set(chosen.map((d) => d.id));
  const wanted = q.trim().toLowerCase();
  const shown = (list ?? []).filter((d) => !wanted || `${d.nameEn} ${d.nameBn}`.toLowerCase().includes(wanted));
  return (
    <div role="group" aria-label={t.districts} className="flex flex-col gap-2.5">
      <p className="text-14 font-semibold text-ink">{t.districts}</p>
      <Chips chosen={chosen} onRemove={(p) => onChange(chosen.filter((x) => x.id !== p.id))} />
      {failed ? (
        <LoadProblem onRetry={retry} />
      ) : !list ? (
        <p className="text-14 text-muted">{t.loading}</p>
      ) : (
        <>
          <TextInput
            label={<span className="sr-only">{t.districtSearch}</span>}
            compact
            icon={<Search size={16} strokeWidth={2} aria-hidden="true" />}
            placeholder={t.districtSearch}
            autoComplete="off"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <div
            data-error={error ? "" : undefined}
            tabIndex={error ? -1 : undefined}
            className={cn("grid max-h-[200px] gap-x-4 gap-y-2 overflow-y-auto rounded-md border p-3 sm:grid-cols-2", error ? "border-error" : "border-border")}
          >
            {shown.length === 0 ? <p className="text-14 text-muted">{t.noMatch}</p> : null}
            {shown.map((d) => {
              const other = ids.has(d.id) ? null : otherZone(d.id);
              return (
                <Checkbox
                  key={d.id}
                  label={
                    <>
                      {d.nameEn}
                      {other ? <span className="text-muted"> · {t.inZone(other)}</span> : null}
                    </>
                  }
                  checked={ids.has(d.id)}
                  onChange={(e) => onChange(e.target.checked ? [...chosen, { id: d.id, nameBn: d.nameBn, nameEn: d.nameEn }] : chosen.filter((x) => x.id !== d.id))}
                  className="text-14"
                />
              );
            })}
          </div>
          {error ? <p className="text-13 text-error">{error}</p> : null}
        </>
      )}
    </div>
  );
}

function ThanaChoice({ chosen, onChange, otherZone, error }: ChoiceProps<Thana>) {
  const { list, failed, retry } = useDistricts();
  const [districtId, setDistrictId] = useState("");
  const [thanas, setThanas] = useState<{ district: string; list: Place[] | null; failed: boolean } | null>(null);

  useEffect(() => {
    if (!districtId) return;
    let current = true;
    api.get<Place[]>(`/locations/thanas?district=${districtId}`).then(
      ({ data }) => current && setThanas({ district: districtId, list: data, failed: false }),
      () => current && setThanas({ district: districtId, list: null, failed: true }),
    );
    return () => {
      current = false;
    };
  }, [districtId]);

  const own = thanas?.district === districtId ? thanas : null;
  const ids = new Set(chosen.map((x) => x.id));
  return (
    <div role="group" aria-label={t.thanas} className="flex flex-col gap-2.5">
      <p className="text-14 font-semibold text-ink">
        {t.thanas} <span className="font-normal text-muted">· {t.thanasHint}</span>
      </p>
      <Chips chosen={chosen} onRemove={(p) => onChange(chosen.filter((x) => x.id !== p.id))} />
      {failed ? (
        <LoadProblem onRetry={retry} />
      ) : (
        <Select compact label={t.pickDistrict} value={districtId} onChange={(e) => setDistrictId(e.target.value)} disabled={!list}>
          <option value="">{t.chooseDistrict}</option>
          {(list ?? []).map((d) => (
            <option key={d.id} value={d.id}>
              {d.nameEn}
            </option>
          ))}
        </Select>
      )}
      {districtId ? (
        own?.failed ? (
          <LoadProblem onRetry={() => setDistrictId((d) => d)} />
        ) : !own?.list ? (
          <p className="text-14 text-muted">{t.loading}</p>
        ) : (
          <div
            data-error={error ? "" : undefined}
            tabIndex={error ? -1 : undefined}
            className={cn("grid max-h-[200px] gap-x-4 gap-y-2 overflow-y-auto rounded-md border p-3 sm:grid-cols-2", error ? "border-error" : "border-border")}
          >
            {own.list.map((x) => {
              const other = ids.has(x.id) ? null : otherZone(x.id);
              return (
                <Checkbox
                  key={x.id}
                  label={
                    <>
                      {x.nameEn}
                      {other ? <span className="text-muted"> · {t.inZone(other)}</span> : null}
                    </>
                  }
                  checked={ids.has(x.id)}
                  onChange={(e) =>
                    onChange(
                      e.target.checked
                        ? [...chosen, { id: x.id, nameBn: x.nameBn, nameEn: x.nameEn, districtId: Number(districtId) }]
                        : chosen.filter((c) => c.id !== x.id),
                    )
                  }
                  className="text-14"
                />
              );
            })}
          </div>
        )
      ) : null}
      {error ? <p className="text-13 text-error">{error}</p> : null}
    </div>
  );
}
