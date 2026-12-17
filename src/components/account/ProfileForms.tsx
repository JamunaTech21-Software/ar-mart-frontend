"use client";

import { useState, type FormEvent } from "react";
import { Alert, Button, PhoneInput, TextInput } from "@/components/ui";
import { en } from "@/i18n/en";
import { api, userMessage } from "@/lib/api";
import type { Customer } from "@/lib/api/auth-types";
import { isEmail } from "@/lib/auth";
import { fieldErrors, focusFirstError } from "@/lib/forms";
import { updateCustomer, useSession } from "@/lib/session";
import { passwordError } from "@/components/auth/EmailForm";
import { AccountCard } from "./AccountCard";

const t = en.account.profile;

/** Profile and password, in the card style of PDF 09 (AM-50). */
export function ProfileForms() {
  const { customer } = useSession();
  if (!customer) return null;
  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      <DetailsForm customer={customer} />
      <PasswordForm customer={customer} />
    </div>
  );
}

function DetailsForm({ customer }: { customer: Customer }) {
  const [name, setName] = useState(customer.name);
  const [email, setEmail] = useState(customer.email ?? "");
  const [errors, setErrors] = useState<{ name?: string; email?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const address = email.trim();
    // Someone who signs in by phone may leave the email empty.
    const emailOk = address ? isEmail(address) : customer.phone !== null;
    const found = {
      name: name.trim().length < 2 ? en.auth.errors.name : undefined,
      email: emailOk ? undefined : en.auth.errors.email,
    };
    setErrors(found);
    setSaved(false);
    if (found.name || found.email) return focusFirstError(form);
    setBusy(true);
    try {
      const { data } = await api.patch<Customer>("/me", { name: name.trim(), email: address || null });
      updateCustomer(data);
      setName(data.name);
      setEmail(data.email ?? "");
      setSaved(true);
    } catch (err) {
      const byField = fieldErrors(err);
      setErrors(Object.keys(byField).length > 0 ? byField : { form: userMessage(err) });
      focusFirstError(form);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AccountCard title={en.account.menu.profile} heading="h1">
      <form onSubmit={submit} noValidate aria-busy={busy} className="grid gap-4 md:grid-cols-2">
        <TextInput
          label={en.auth.name}
          required
          autoComplete="name"
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
        />
        {customer.phone ? (
          <PhoneInput label={en.auth.phone} value={customer.phone} disabled hint={t.phoneHint} />
        ) : null}
        <TextInput
          label={en.auth.email}
          required={customer.phone === null}
          type="email"
          autoComplete="email"
          placeholder={en.auth.emailPlaceholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        {errors.form || saved ? (
          <Alert tone={saved ? "success" : "error"} className="md:col-span-2">
            {saved ? t.saved : errors.form}
          </Alert>
        ) : null}
        <div className="md:col-span-2">
          <Button type="submit">{busy ? en.auth.busy : t.save}</Button>
        </div>
      </form>
    </AccountCard>
  );
}

type PasswordErrors = { currentPassword?: string; newPassword?: string; repeat?: string; form?: string };

function PasswordForm({ customer }: { customer: Customer }) {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [errors, setErrors] = useState<PasswordErrors>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const title = customer.hasPassword ? t.changePassword : t.setPassword;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const found: PasswordErrors = {
      currentPassword: customer.hasPassword ? passwordError(current, false) : undefined,
      newPassword: passwordError(password, true),
      repeat: password === repeat ? undefined : en.auth.errors.repeat,
    };
    setErrors(found);
    setSaved(false);
    if (Object.values(found).some(Boolean)) return focusFirstError(form);
    setBusy(true);
    try {
      const { data } = await api.post<Customer>("/me/password", {
        newPassword: password,
        ...(customer.hasPassword ? { currentPassword: current } : {}),
      });
      updateCustomer(data);
      setCurrent("");
      setPassword("");
      setRepeat("");
      setSaved(true);
    } catch (err) {
      const byField = fieldErrors(err);
      setErrors(Object.keys(byField).length > 0 ? byField : { form: userMessage(err) });
      focusFirstError(form);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AccountCard title={title}>
      {customer.email === null ? (
        <Alert tone="info">{t.emailFirst}</Alert>
      ) : (
        <form onSubmit={submit} noValidate aria-busy={busy} className="grid gap-4 md:grid-cols-2">
          {/* Lets password managers save the new password with the right account. */}
          <input type="email" autoComplete="username" value={customer.email} readOnly hidden />
          {customer.hasPassword ? (
            <TextInput
              label={t.currentPassword}
              required
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              error={errors.currentPassword}
              className="md:col-span-2 md:w-[calc(50%-8px)]"
            />
          ) : null}
          <TextInput
            label={en.auth.newPassword}
            required
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint={en.auth.passwordHint}
            error={errors.newPassword}
          />
          <TextInput
            label={en.auth.repeatPassword}
            required
            type="password"
            autoComplete="new-password"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
            error={errors.repeat}
          />
          {errors.form || saved ? (
            <Alert tone={saved ? "success" : "error"} className="md:col-span-2">
              {saved ? t.passwordSaved : errors.form}
            </Alert>
          ) : null}
          <div className="md:col-span-2">
            <Button type="submit">{busy ? en.auth.busy : en.auth.reset.submit}</Button>
          </div>
        </form>
      )}
    </AccountCard>
  );
}
