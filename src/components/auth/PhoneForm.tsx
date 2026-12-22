"use client";

import { useState, type FormEvent } from "react";
import { Alert, Button, PhoneInput, TextInput } from "@/components/ui";
import { en } from "@/i18n/en";
import { isApiError } from "@/lib/api";
import { authErrorMessage, normalizePhone, OTP_LENGTH, requestOtp, RESEND_WAIT, retryAfterSeconds, verifyOtp } from "@/lib/auth";
import { useCountdown } from "@/lib/countdown";
import { CodeStep } from "./CodeStep";

const t = en.auth;

type Errors = { name?: string; phone?: string; code?: string; form?: string };

type PhoneFormProps = {
  mode: "login" | "register";
  onSignedIn: (isNew: boolean) => void;
  /** The number has no account yet: the Register tab must ask for a name. */
  onNewNumber: () => void;
};

/**
 * Sign in or register with a code by SMS (PDF 08). First the number, then the code.
 * The form stays in place when the tab changes, so the number and the code are kept.
 */
export function PhoneForm({ mode, onSignedIn, onNewNumber }: PhoneFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  /** The number the last code went to; null before that. */
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [needsName, setNeedsName] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const { seconds, start } = useCountdown();
  const register = mode === "register";

  function nameError() {
    return register && name.trim().length < 2 ? t.errors.name : undefined;
  }

  async function sendCode() {
    const number = normalizePhone(phone);
    const found: Errors = { name: nameError(), phone: number ? undefined : t.errors.phone };
    setErrors(found);
    if (!number || found.name) return;
    setBusy(true);
    try {
      const { data } = await requestOtp(number);
      setSentTo(number);
      setCode("");
      start(data.resendAfterSeconds);
    } catch (err) {
      const wait = retryAfterSeconds(err);
      if (wait !== null && wait <= RESEND_WAIT) {
        // A code went out less than a minute ago (e.g. before a page reload): let it be entered.
        setSentTo(number);
        start(wait);
      } else {
        setErrors({ form: wait === null ? authErrorMessage(err) : t.errors.wait(wait) });
      }
    } finally {
      setBusy(false);
    }
  }

  async function verify(number: string) {
    const found: Errors = { name: nameError(), code: code.length === OTP_LENGTH ? undefined : t.errors.code };
    setErrors(found);
    if (found.name || found.code) return;
    setBusy(true);
    try {
      const { data } = await verifyOtp({ phone: number, code, ...(register ? { name: name.trim() } : {}) });
      // Stays busy: the next page is opening.
      onSignedIn(data.isNewCustomer);
    } catch (err) {
      setBusy(false);
      if (isApiError(err) && err.code === "REGISTRATION_REQUIRED") {
        setNeedsName(true);
        onNewNumber();
        return;
      }
      const message = authErrorMessage(err);
      setErrors(isApiError(err) && err.code.startsWith("OTP_") ? { code: message } : { form: message });
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    void (sentTo ? verify(sentTo) : sendCode());
  }

  return (
    <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-3.5">
      {register && needsName ? <Alert tone="info">{t.newNumber}</Alert> : null}
      {register ? (
        <TextInput
          label={t.name}
          autoComplete="name"
          placeholder={t.namePlaceholder}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          autoFocus={needsName}
        />
      ) : null}
      <PhoneInput
        label={t.phone}
        placeholder={t.phonePlaceholder}
        value={phone}
        onChange={(e) => {
          setPhone(e.target.value);
          // A code belongs to one number, so another number starts again.
          setSentTo(null);
          setCode("");
          setNeedsName(false);
        }}
        error={errors.phone}
      />
      {sentTo ? (
        <CodeStep
          code={code}
          onCodeChange={setCode}
          sentTo={sentTo}
          error={errors.code}
          seconds={seconds}
          busy={busy}
          onResend={sendCode}
        />
      ) : null}
      {errors.form ? <Alert tone="error">{errors.form}</Alert> : null}
      <Button type="submit" size="lg" fullWidth className="mt-0.5">
        {busy ? t.busy : sentTo ? (register ? t.createAccount : t.signIn) : t.sendCode}
      </Button>
    </form>
  );
}
