"use client";

import { useState, type FormEvent } from "react";
import { Alert, Button, Modal, Textarea } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, isApiError } from "@/lib/api";
import type { AdminCustomerSmsResult } from "@/lib/api/admin-types";

const t = en.admin.customers.sms;
/** As the API allows (AM-127). */
export const MAX_SMS_LENGTH = 480;
export const MAX_SMS_RECIPIENTS = 500;

/** The ticked numbers, one customer (AM-129), or everyone in the list as it is filtered now. */
export type SmsTarget =
  | { kind: "ticked"; phones: string[] }
  | { kind: "one"; phone: string; name: string }
  | { kind: "filter"; filter: { q?: string; district?: number; segment?: string }; total: number; filtered: boolean };

/** SMS parts as the API counts them: 160 (153) for plain Latin text, 70 (67) for Bangla. */
export function smsParts(text: string): number {
  const [one, many] = /^[\x00-\x7F]*$/.test(text) ? [160, 153] : [70, 67];
  return text.length <= one ? 1 : Math.ceil(text.length / many);
}

type CustomerSmsProps = { target: SmsTarget; onClose: () => void; onSent: (result: AdminCustomerSmsResult) => void };

/**
 * "Send SMS" (PDF 18 has only the button; the dialog is from the UI kit). It shows who gets it, the text with
 * its characters and parts, and asks a second time before anything is sent.
 */
export function CustomerSms({ target, onClose, onSent }: CustomerSmsProps) {
  const [text, setText] = useState("");
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const people = target.kind === "ticked" ? target.phones.length : target.kind === "one" ? 1 : target.total;
  const tooMany = people > MAX_SMS_RECIPIENTS;
  const parts = smsParts(text);
  const who =
    target.kind === "ticked"
      ? t.toTicked(people)
      : target.kind === "one"
        ? en.admin.customer.smsTo(target.name, `+88 ${target.phone}`)
        : target.filtered
          ? t.toFilter(people)
          : t.toAll(people);

  function next(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (tooMany) return;
    const trimmed = text.trim();
    if (!trimmed) return setError(t.errors.empty);
    if (text.length > MAX_SMS_LENGTH) return setError(t.errors.long(MAX_SMS_LENGTH));
    setFailure(null);
    setChecking(true);
  }

  async function send() {
    setBusy(true);
    setFailure(null);
    try {
      const body =
        target.kind === "filter"
          ? { text: text.trim(), filter: target.filter }
          : { text: text.trim(), phones: target.kind === "one" ? [target.phone] : target.phones };
      const { data } = await api.post<AdminCustomerSmsResult>("/admin/customers/sms", body);
      onSent(data);
    } catch (err) {
      setBusy(false);
      setChecking(false);
      const total = isApiError(err) ? (err.details as { total?: number } | null | undefined)?.total : undefined;
      setFailure(total !== undefined ? t.tooMany(MAX_SMS_RECIPIENTS) : adminErrorMessage(err));
    }
  }

  return (
    <Modal title={t.title} onClose={onClose} busy={busy}>
      <p className="text-15 font-semibold text-ink">{who}</p>
      <p className="mt-0.5 text-13 text-muted">{t.skippedNote}</p>
      {tooMany ? (
        <>
          <Alert tone="warning" className="mt-4">
            {t.tooMany(MAX_SMS_RECIPIENTS)}
          </Alert>
          <div className="mt-5 flex justify-end">
            <Button variant="outline" onClick={onClose}>
              {t.cancel}
            </Button>
          </div>
        </>
      ) : checking ? (
        <>
          <blockquote className="mt-4 rounded-md border border-border bg-cream px-3.5 py-3 text-14 whitespace-pre-line break-words text-ink">
            {text.trim()}
          </blockquote>
          <Alert tone="warning" className="mt-4">
            {t.check(people, parts)}
          </Alert>
          <div className="mt-5 flex flex-wrap justify-end gap-2.5">
            <Button variant="text" onClick={busy ? undefined : () => setChecking(false)}>
              {t.back}
            </Button>
            <Button autoFocus aria-busy={busy} onClick={busy ? undefined : () => void send()}>
              {busy ? t.sending : t.send(people)}
            </Button>
          </div>
        </>
      ) : (
        <form onSubmit={next} noValidate className="mt-4">
          <Textarea
            label={t.text}
            required
            autoFocus
            rows={4}
            placeholder={t.placeholder}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError(null);
            }}
            error={error}
            hint={text ? t.count(text.length, MAX_SMS_LENGTH, parts) : t.banglaHint}
          />
          {failure ? (
            <Alert tone="error" className="mt-4">
              {failure}
            </Alert>
          ) : null}
          <div className="mt-5 flex flex-wrap justify-end gap-2.5">
            <Button variant="text" onClick={onClose}>
              {t.cancel}
            </Button>
            <Button type="submit">{t.next}</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
