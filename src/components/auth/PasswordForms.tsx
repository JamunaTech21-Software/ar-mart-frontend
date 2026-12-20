"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { Alert, Button, ButtonLink, TextInput } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { cn } from "@/lib/cn";
import { MIN_STAFF_PASSWORD_LENGTH, requestAdminPasswordLink, setAdminPassword } from "@/lib/admin-auth";
import { isApiError } from "@/lib/api";
import { authErrorMessage, isEmail, MIN_PASSWORD_LENGTH, requestPasswordReset, resetPassword } from "@/lib/auth";
import { fieldErrors } from "@/lib/forms";

const t = en.auth;

/*
 * Forgot and reset password, for customers (AM-48) and for staff (AM-87). Not in the PDF: the same card and
 * parts as the sign-in page of each (PDF 08 and PDF 11).
 */

const areas = {
  customer: {
    requestLink: requestPasswordReset,
    setPassword: resetPassword,
    login: routes.login,
    forgot: routes.forgotPassword,
    minLength: MIN_PASSWORD_LENGTH,
    text: { ...t, emailPlaceholder: t.emailPlaceholder as string | undefined },
    heading: "text-22",
  },
  staff: {
    requestLink: requestAdminPasswordLink,
    setPassword: setAdminPassword,
    login: routes.adminLogin,
    forgot: routes.adminForgotPassword,
    minLength: MIN_STAFF_PASSWORD_LENGTH,
    text: { ...en.admin.password, emailPlaceholder: undefined },
    heading: "font-sans text-24",
  },
} as const;

type Area = keyof typeof areas;

export function ForgotPasswordForm({ area = "customer" }: { area?: Area }) {
  const a = areas[area];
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
      await a.requestLink(address);
      setSentTo(address);
    } catch (err) {
      setErrors({ form: authErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel area={area} title={a.text.forgot.title} text={a.text.forgot.text}>
      {sentTo ? (
        <Alert tone="success">{a.text.forgot.sent(sentTo)}</Alert>
      ) : (
        <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-3.5">
          <TextInput
            label={t.email}
            type="email"
            autoComplete={area === "staff" ? "username" : "email"}
            placeholder={a.text.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
          />
          {errors.form ? <Alert tone="error">{errors.form}</Alert> : null}
          <Button type="submit" size="lg" fullWidth className="mt-0.5">
            {busy ? t.busy : a.text.forgot.submit}
          </Button>
        </form>
      )}
      <p className="mt-4 text-center">
        <Link
          href={a.login}
          className="relative text-15 font-medium text-primary before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline"
        >
          {a.text.backToSignIn}
        </Link>
      </p>
    </Panel>
  );
}

/** `token` comes from the link in the email. */
export function ResetPasswordForm({ token, area = "customer" }: { token: string; area?: Area }) {
  const a = areas[area];
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [errors, setErrors] = useState<{ password?: string; repeat?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  /** The link was used before, has expired or is not complete: only a new one helps. */
  const [deadLink, setDeadLink] = useState(!token);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const found = {
      password: password.length < a.minLength ? a.text.passwordHint : undefined,
      repeat: password === repeat ? undefined : t.errors.repeat,
    };
    setErrors(found);
    if (found.password || found.repeat) return;
    setBusy(true);
    try {
      await a.setPassword({ token, password });
      setDone(true);
    } catch (err) {
      const fields = fieldErrors(err);
      if ((isApiError(err) && err.code === "TOKEN_INVALID") || fields.token) setDeadLink(true);
      else setErrors(fields.password ? { password: fields.password } : { form: authErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <Panel area={area} title={a.text.reset.title}>
        <Alert tone="success">{a.text.reset.done}</Alert>
        <ButtonLink href={a.login} size="lg" fullWidth className="mt-4">
          {a.text.signIn}
        </ButtonLink>
      </Panel>
    );
  }
  if (deadLink) {
    return (
      <Panel area={area} title={a.text.reset.title}>
        <Alert tone="error">{t.errors.linkInvalid}</Alert>
        <ButtonLink href={a.forgot} size="lg" fullWidth className="mt-4">
          {t.reset.newLink}
        </ButtonLink>
      </Panel>
    );
  }
  return (
    <Panel area={area} title={a.text.reset.title} text={a.text.reset.text}>
      <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-3.5">
        <TextInput
          label={t.newPassword}
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint={a.text.passwordHint}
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
          {busy ? t.busy : a.text.reset.submit}
        </Button>
      </form>
    </Panel>
  );
}

type PanelProps = { area: Area; title: string; text?: string; children: ReactNode };

function Panel({ area, title, text, children }: PanelProps) {
  return (
    <>
      <h1 className={cn("font-bold text-ink", areas[area].heading)}>{title}</h1>
      {text ? <p className="mt-1.5 text-15 text-muted">{text}</p> : null}
      <div className="mt-[22px]">{children}</div>
    </>
  );
}
