"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { Alert, Button, Checkbox, Chip, PhoneInput, Textarea, TextInput } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { api, userMessage } from "@/lib/api";
import type { Address, AddressLabel } from "@/lib/api/address-types";
import type { Customer } from "@/lib/api/auth-types";
import { normalizePhone } from "@/lib/auth";
import { fieldErrors, focusFirstError } from "@/lib/forms";
import { usePlaces } from "@/lib/places";
import { AccountCard } from "./AccountCard";
import { PlaceFields } from "./PlaceFields";
import { showSuccess } from "@/lib/notice";

const t = en.account.addresses;
const LABELS: AddressLabel[] = ["HOME", "OFFICE", "OTHER"];

type Errors = Partial<Record<"recipientName" | "phone" | "divisionId" | "districtId" | "thanaId" | "addressLine" | "form", string>>;

/**
 * Add or change an address. Not drawn in the PDF: the fields follow the delivery form of PDF 05, in the
 * card of PDF 09 (AM-50).
 */
export function AddressForm({ address, customer }: { address?: Address; customer: Customer }) {
  const router = useRouter();
  const labelsId = useId();
  const [values, setValues] = useState({
    label: address?.label ?? "HOME",
    recipientName: address?.recipientName ?? customer.name,
    phone: address?.phone ?? customer.phone ?? "",
    divisionId: String(address?.division.id ?? ""),
    districtId: String(address?.district.id ?? ""),
    thanaId: String(address?.thana.id ?? ""),
    addressLine: address?.addressLine ?? "",
    isDefault: false,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const places = usePlaces(values.divisionId, values.districtId);

  function change(next: Partial<typeof values>) {
    setValues((v) => ({ ...v, ...next }));
    setErrors((e) => ({ ...e, ...Object.fromEntries(Object.keys(next).map((field) => [field, undefined])) }));
  }

  /** Back to the list. Replaces the form in the history, so Back does not open it again. */
  const close = () => router.replace(routes.addresses);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const phone = normalizePhone(values.phone);
    const found: Errors = {
      recipientName: values.recipientName.trim().length < 2 ? t.errors.recipientName : undefined,
      phone: phone ? undefined : en.auth.errors.phone,
      divisionId: values.divisionId ? undefined : t.errors.division,
      districtId: values.districtId ? undefined : t.errors.district,
      thanaId: values.thanaId ? undefined : t.errors.thana,
      addressLine: values.addressLine.trim().length < 5 ? t.errors.addressLine : undefined,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return focusFirstError(form);
    const body = {
      label: values.label,
      recipientName: values.recipientName.trim(),
      phone,
      divisionId: Number(values.divisionId),
      districtId: Number(values.districtId),
      thanaId: Number(values.thanaId),
      addressLine: values.addressLine.trim(),
      // The API accepts only true here: there is always exactly one default address.
      ...(values.isDefault ? { isDefault: true } : {}),
    };
    setBusy(true);
    try {
      await (address ? api.patch(`/me/addresses/${address.id}`, body) : api.post("/me/addresses", body));
      showSuccess(address ? en.notices.addressUpdated : en.notices.addressAdded);
      close();
    } catch (err) {
      const byField: Errors = fieldErrors(err);
      setErrors(Object.keys(byField).length > 0 ? byField : { form: userMessage(err) });
      setBusy(false);
      focusFirstError(form);
    }
  }

  async function remove(id: number) {
    if (busy) return;
    setBusy(true);
    setErrors({});
    try {
      await api.delete(`/me/addresses/${id}`);
      showSuccess(en.notices.addressDeleted);
      close();
    } catch (err) {
      setErrors({ form: userMessage(err) });
      setBusy(false);
    }
  }

  return (
    <AccountCard title={address ? t.editTitle : t.add} heading="h1">
      <form onSubmit={submit} noValidate aria-busy={busy} className="grid gap-4 md:grid-cols-2">
        <TextInput
          label={t.recipientName}
          required
          autoComplete="name"
          maxLength={100}
          value={values.recipientName}
          onChange={(e) => change({ recipientName: e.target.value })}
          error={errors.recipientName}
        />
        <PhoneInput
          label={en.auth.phone}
          required
          placeholder={en.auth.phonePlaceholder}
          value={values.phone}
          onChange={(e) => change({ phone: e.target.value })}
          error={errors.phone}
        />
        <PlaceFields places={places} values={values} onChange={change} errors={errors} />
        <div role="group" aria-labelledby={labelsId}>
          <p id={labelsId} className="mb-2 text-15 font-semibold text-ink">
            {t.label}
          </p>
          <div className="flex h-[46px] items-center gap-2">
            {LABELS.map((label) => (
              <Chip key={label} selected={values.label === label} onClick={() => change({ label })}>
                {t.labels[label]}
              </Chip>
            ))}
          </div>
        </div>
        <Textarea
          label={t.addressLine}
          required
          placeholder={t.addressLinePlaceholder}
          autoComplete="street-address"
          maxLength={255}
          value={values.addressLine}
          onChange={(e) => change({ addressLine: e.target.value })}
          error={errors.addressLine}
          className="md:col-span-2"
        />
        {address?.isDefault ? null : (
          <Checkbox
            label={t.makeDefault}
            checked={values.isDefault}
            onChange={(e) => change({ isDefault: e.target.checked })}
            className="md:col-span-2"
          />
        )}
        {places.failed ? (
          <div className="flex flex-wrap items-center gap-3 md:col-span-2">
            <Alert tone="error" className="flex-1">
              {t.errors.places}
            </Alert>
            <Button variant="outline" onClick={places.retry}>
              {en.account.tryAgain}
            </Button>
          </div>
        ) : null}
        {errors.form ? (
          <Alert tone="error" className="md:col-span-2">
            {errors.form}
          </Alert>
        ) : null}
        <div className="flex flex-wrap gap-3 md:col-span-2">
          <Button type="submit">{busy ? en.auth.busy : t.save}</Button>
          <Button variant="outline" onClick={close}>
            {t.cancel}
          </Button>
          {address && !confirming ? (
            <Button variant="text" onClick={() => setConfirming(true)} className="sm:ml-auto">
              {t.delete}
            </Button>
          ) : null}
        </div>
        {address && confirming ? (
          <div
            role="group"
            aria-label={t.deleteQuestion}
            className="flex flex-wrap items-center gap-3 border-t border-border pt-4 md:col-span-2"
          >
            <p className="w-full text-15 text-ink sm:w-auto sm:flex-1">{t.deleteQuestion}</p>
            <Button variant="danger" onClick={() => void remove(address.id)}>
              {t.deleteConfirm}
            </Button>
            <Button variant="outline" autoFocus onClick={() => setConfirming(false)}>
              {t.keep}
            </Button>
          </div>
        ) : null}
      </form>
    </AccountCard>
  );
}
