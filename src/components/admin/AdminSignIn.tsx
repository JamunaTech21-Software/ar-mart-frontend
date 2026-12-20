"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { CodeStep } from "@/components/auth/CodeStep";
import { Alert, Button, Checkbox, TextInput } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { adminAuthErrorMessage, adminNextPath, resendAdminCode, startAdminSignIn, verifyAdminCode } from "@/lib/admin-auth";
import { isApiError } from "@/lib/api";
import type { AdminChallenge } from "@/lib/api/admin-types";
import { isEmail, OTP_LENGTH, RESEND_WAIT, retryAfterSeconds } from "@/lib/auth";
import { useCountdown } from "@/lib/countdown";

const t = en.admin.login;
const errorText = en.auth.errors;

/** PDF 11 draws the labels a little smaller than the shop does. */
const fieldLabel = "[&_label]:text-14 [&_label]:leading-[18px]";

type Errors = { email?: string; password?: string; code?: string; form?: string };

/** Staff sign-in (PDF 11): email and password, then the SMS code in the same card. */
export function AdminSignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  /** The sign-in that waits for its code; null on the password step. */
  const [challenge, setChallenge] = useState<AdminChallenge | null>(null);
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const { seconds, start } = useCountdown();

  function codeSent(next: AdminChallenge) {
    setChallenge(next);
    setCode("");
    // Not counted from resendAt: the clock of this device may be wrong.
    start(RESEND_WAIT);
  }

  function backToPassword(message?: string) {
    setChallenge(null);
    setCode("");
    setPassword("");
    setErrors({ form: message });
  }

  async function signIn() {
    const address = email.trim();
    const found: Errors = {
      email: isEmail(address) ? undefined : errorText.email,
      password: password ? undefined : errorText.password,
    };
    setErrors(found);
    if (found.email || found.password) return;
    setBusy(true);
    try {
      codeSent((await startAdminSignIn({ email: address, password, remember })).data);
    } catch (err) {
      const wait = retryAfterSeconds(err);
      setErrors({ form: wait === null ? adminAuthErrorMessage(err) : errorText.wait(wait) });
    } finally {
      setBusy(false);
    }
  }

  async function resend(current: AdminChallenge) {
    setErrors({});
    setBusy(true);
    try {
      codeSent((await resendAdminCode(current.challengeId)).data);
    } catch (err) {
      const wait = retryAfterSeconds(err);
      if (isApiError(err) && err.code === "OTP_EXPIRED") backToPassword(t.signInAgain);
      else if (wait !== null && wait <= RESEND_WAIT) start(wait);
      else setErrors({ form: wait === null ? adminAuthErrorMessage(err) : errorText.wait(wait) });
    } finally {
      setBusy(false);
    }
  }

  async function verify(current: AdminChallenge) {
    if (code.length !== OTP_LENGTH) return setErrors({ code: errorText.code });
    setErrors({});
    setBusy(true);
    try {
      await verifyAdminCode({ challengeId: current.challengeId, code });
      // Stays busy: the next page is opening. A full load, so nothing of an earlier login is left.
      window.location.replace(adminNextPath(window.location.search, window.location.origin));
    } catch (err) {
      setBusy(false);
      const message = adminAuthErrorMessage(err);
      setErrors(isApiError(err) && err.code.startsWith("OTP_") ? { code: message } : { form: message });
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    void (challenge ? verify(challenge) : signIn());
  }

  return (
    <>
      <h1 className="font-sans text-24 font-bold text-ink">{challenge ? t.codeTitle : t.title}</h1>
      <p className="mt-1 text-15 text-muted">{challenge ? t.codeText : t.text}</p>
      <form onSubmit={submit} noValidate aria-busy={busy} className="mt-5 flex flex-col gap-4">
        {challenge ? (
          <CodeStep
            code={code}
            onCodeChange={setCode}
            sentTo={challenge.phoneHint}
            error={errors.code}
            seconds={seconds}
            busy={busy}
            onResend={() => void resend(challenge)}
          />
        ) : (
          <>
            <TextInput
              label={t.email}
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              className={fieldLabel}
            />
            <TextInput
              label={t.password}
              labelEnd={
                <Link
                  href={routes.adminForgotPassword}
                  className="relative text-14 text-primary before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline"
                >
                  {t.forgot}
                </Link>
              }
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              className={fieldLabel}
            />
            <Checkbox
              label={t.remember}
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="ml-1"
            />
          </>
        )}
        {errors.form ? <Alert tone="error">{errors.form}</Alert> : null}
        <Button type="submit" size="lg" fullWidth iconStart={<Lock size={16} strokeWidth={2} aria-hidden="true" />}>
          {busy ? en.auth.busy : t.submit}
        </Button>
        {challenge ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => backToPassword()}
            className="min-h-control text-15 font-medium text-primary enabled:hover:underline"
          >
            {t.back}
          </button>
        ) : (
          <Alert
            tone="info"
            icon={<ShieldCheck size={16} strokeWidth={2} aria-hidden="true" />}
            className="[&>div]:text-14 [&>div]:leading-5 [&>span]:mt-0.5 [&>span]:self-start"
          >
            {t.twoStep}
          </Alert>
        )}
      </form>
    </>
  );
}
