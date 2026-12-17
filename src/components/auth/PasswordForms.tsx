"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { Alert, Button, ButtonLink, TextInput } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { authErrorMessage, isEmail, requestPasswordReset, resetPassword } from "@/lib/auth";
import { passwordError } from "./EmailForm";

const t = en.auth;

/* Forgot and reset password. Not in the PDF: same card and parts as PDF 08 (AM-48). */

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ email?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const address = email.trim();
    if (!isEmail(address)) return setErrors({ email: t.errors.email });
    setErrors({});
    setBusy(true);
    try {
      await requestPasswordReset(address);
      setSentTo(address);
    } catch (err) {
      setErrors({ form: authErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title={t.forgot.title} text={t.forgot.text}>
      {sentTo ? (
        <Alert tone="success">{t.forgot.sent(sentTo)}</Alert>
      ) : (
        <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-3.5">
          <TextInput
            label={t.email}
            type="email"
            autoComplete="email"
            placeholder={t.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
          />
          {errors.form ? <Alert tone="error">{errors.form}</Alert> : null}
          <Button type="submit" size="lg" fullWidth className="mt-0.5">
            {busy ? t.busy : t.forgot.submit}
          </Button>
        </form>
      )}
      <p className="mt-4 text-center">
        <Link
          href={routes.login}
          className="relative text-15 font-medium text-primary before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline"
        >
          {t.backToSignIn}
        </Link>
      </p>
    </Panel>
  );
}

/** `token` comes from the link in the email. */
export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [errors, setErrors] = useState<{ password?: string; repeat?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const found = {
      password: passwordError(password, true),
      repeat: password === repeat ? undefined : t.errors.repeat,
    };
    setErrors(found);
    if (found.password || found.repeat) return;
    setBusy(true);
    try {
      await resetPassword({ token, password });
      setDone(true);
    } catch (err) {
      setErrors({ form: authErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <Panel title={t.reset.title}>
        <Alert tone="success">{t.reset.done}</Alert>
        <ButtonLink href={routes.login} size="lg" fullWidth className="mt-4">
          {t.signIn}
        </ButtonLink>
      </Panel>
    );
  }
  if (!token) {
    return (
      <Panel title={t.reset.title}>
        <Alert tone="error">{t.errors.linkInvalid}</Alert>
        <ButtonLink href={routes.forgotPassword} size="lg" fullWidth className="mt-4">
          {t.reset.newLink}
        </ButtonLink>
      </Panel>
    );
  }
  return (
    <Panel title={t.reset.title} text={t.reset.text}>
      <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-3.5">
        <TextInput
          label={t.newPassword}
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint={t.passwordHint}
          error={errors.password}
        />
        <TextInput
          label={t.repeatPassword}
          type="password"
          autoComplete="new-password"
          value={repeat}
          onChange={(e) => setRepeat(e.target.value)}
          error={errors.repeat}
        />
        {errors.form ? <Alert tone="error">{errors.form}</Alert> : null}
        <Button type="submit" size="lg" fullWidth className="mt-0.5">
          {busy ? t.busy : t.reset.submit}
        </Button>
      </form>
    </Panel>
  );
}

function Panel({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <>
      <h1 className="text-22 font-bold text-ink">{title}</h1>
      {text ? <p className="mt-1.5 text-15 text-muted">{text}</p> : null}
      <div className="mt-[22px]">{children}</div>
    </>
  );
}
