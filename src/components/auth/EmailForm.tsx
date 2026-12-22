"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Alert, Button, PasswordInput, TextInput } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { authErrorMessage, isEmail, MIN_PASSWORD_LENGTH, registerWithEmail, signInWithEmail } from "@/lib/auth";

const t = en.auth;

type Errors = { name?: string; email?: string; password?: string; form?: string };

/** Sign in or register with email and password: the second option of PDF 08, in the same style. */
export function EmailForm({ mode, onSignedIn }: { mode: "login" | "register"; onSignedIn: (isNew: boolean) => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const register = mode === "register";

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const address = email.trim();
    const found: Errors = {
      name: register && name.trim().length < 2 ? t.errors.name : undefined,
      email: isEmail(address) ? undefined : t.errors.email,
      password: passwordError(password, register),
    };
    setErrors(found);
    if (found.name || found.email || found.password) return;
    setBusy(true);
    try {
      const { data } = await (register
        ? registerWithEmail({ name: name.trim(), email: address, password })
        : signInWithEmail({ email: address, password }));
      // Stays busy: the next page is opening.
      onSignedIn(data.isNewCustomer);
    } catch (err) {
      setErrors({ form: authErrorMessage(err) });
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-3.5">
      {register ? (
        <TextInput
          label={t.name}
          autoComplete="name"
          placeholder={t.namePlaceholder}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
        />
      ) : null}
      <TextInput
        label={t.email}
        type="email"
        autoComplete="email"
        placeholder={t.emailPlaceholder}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errors.email}
      />
      <div>
        <PasswordInput
          label={t.password}
          autoComplete={register ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint={register ? t.passwordHint : undefined}
          error={errors.password}
        />
        {register ? null : (
          <Link
            href={routes.forgotPassword}
            className="relative mt-1.5 inline-block text-14 font-medium text-primary before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline"
          >
            {t.forgotPassword}
          </Link>
        )}
      </div>
      {errors.form ? <Alert tone="error">{errors.form}</Alert> : null}
      <Button type="submit" size="lg" fullWidth className="mt-0.5">
        {busy ? t.busy : register ? t.createAccount : t.signIn}
      </Button>
    </form>
  );
}

/** A new password needs 8 characters; an existing one only has to be filled in. */
export function passwordError(password: string, isNew: boolean): string | undefined {
  if (!password) return t.errors.password;
  return isNew && password.length < MIN_PASSWORD_LENGTH ? t.passwordHint : undefined;
}
