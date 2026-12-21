"use client";

import { useState, type FormEvent } from "react";
import { Alert, Button, Modal, PhoneInput, Select, TextInput } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api } from "@/lib/api";
import type { AdminRole, Staff, StaffPasswordLink } from "@/lib/api/admin-types";
import { isEmail, normalizePhone } from "@/lib/auth";
import { fieldErrors, focusFirstError } from "@/lib/forms";

const t = en.admin.staff;
const roles = ["STORE_MANAGER", "OWNER"] as const satisfies readonly AdminRole[];

type Errors = { name?: string; email?: string; phone?: string; role?: string; form?: string };

type StaffFormProps = {
  /** null: a new staff member. */
  staff: Staff | null;
  onClose: () => void;
  onSaved: (staff: Staff) => void;
  /** `created` is set for a new staff member. */
  onLink: (name: string, link: StaffPasswordLink, created?: Staff) => void;
};

/** Add or edit a staff member. A new one gets a link to choose a password. */
export function StaffForm({ staff, onClose, onSaved, onLink }: StaffFormProps) {
  const [name, setName] = useState(staff?.name ?? "");
  const [email, setEmail] = useState(staff?.email ?? "");
  const [phone, setPhone] = useState(staff?.phone ?? "");
  const [role, setRole] = useState<AdminRole>(staff?.role ?? "STORE_MANAGER");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  async function send(action: () => Promise<void>, form?: HTMLFormElement) {
    setBusy(true);
    setErrors({});
    try {
      await action();
    } catch (err) {
      const { name, email, phone, role } = fieldErrors(err);
      const found: Errors = { name, email, phone, role };
      setErrors(Object.values(found).some(Boolean) ? found : { form: adminErrorMessage(err) });
      setBusy(false);
      if (form) focusFirstError(form);
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const number = normalizePhone(phone);
    const found: Errors = {
      name: name.trim().length < 2 ? en.auth.errors.name : undefined,
      email: staff || isEmail(email.trim()) ? undefined : en.auth.errors.email,
      phone: number ? undefined : en.auth.errors.phone,
    };
    setErrors(found);
    if (!number || found.name || found.email) return focusFirstError(form);
    const body = { name: name.trim(), phone: number, role };
    void send(async () => {
      if (staff) {
        onSaved((await api.patch<Staff>(`/admin/staff/${staff.id}`, body)).data);
        return;
      }
      const { data } = await api.post<{ staff: Staff; passwordLink: StaffPasswordLink }>("/admin/staff", {
        ...body,
        email: email.trim(),
      });
      onLink(data.staff.name, data.passwordLink, data.staff);
    }, form);
  }

  function newLink(person: Staff) {
    if (busy) return;
    void send(async () => {
      const { data } = await api.post<StaffPasswordLink>(`/admin/staff/${person.id}/password-link`);
      onLink(person.name, data);
    });
  }

  return (
    <Modal title={staff ? t.editTitle : t.addTitle} onClose={onClose} busy={busy}>
      <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-3.5">
        <TextInput
          label={t.name}
          required
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
        />
        <TextInput
          label={t.email}
          required={!staff}
          type="email"
          autoComplete="off"
          readOnly={staff !== null}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          hint={staff ? t.emailFixed : undefined}
          error={errors.email}
        />
        <PhoneInput
          label={t.phone}
          required
          autoComplete="off"
          placeholder={en.auth.phonePlaceholder}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          hint={t.phoneHint}
          error={errors.phone}
        />
        <Select
          label={t.role}
          value={role}
          onChange={(e) => setRole(e.target.value === "OWNER" ? "OWNER" : "STORE_MANAGER")}
          hint={t.roleHint[role]}
          error={errors.role}
        >
          {roles.map((r) => (
            <option key={r} value={r}>
              {en.admin.roles[r]}
            </option>
          ))}
        </Select>
        {errors.form ? <Alert tone="error">{errors.form}</Alert> : null}
        <div className="mt-1.5 flex flex-wrap items-center justify-end gap-2.5">
          {staff?.isActive && !staff.isYou ? (
            <button
              type="button"
              onClick={() => newLink(staff)}
              className="mr-auto min-h-control text-15 font-medium text-primary hover:underline"
            >
              {t.passwordLink}
            </button>
          ) : null}
          <Button variant="text" onClick={busy ? undefined : onClose}>
            {t.cancel}
          </Button>
          <Button type="submit">{busy ? t.saving : staff ? t.save : t.create}</Button>
        </div>
      </form>
    </Modal>
  );
}
