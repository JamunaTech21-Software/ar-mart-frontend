"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Alert, Button, PhoneInput, Textarea, TextInput } from "@/components/ui";
import { en } from "@/i18n/en";
import { refreshShop } from "@/lib/actions/refresh-shop";
import { adminErrorMessage } from "@/lib/admin-session";
import { api } from "@/lib/api";
import type { AdminSocialPlatform, AdminStoreDetails } from "@/lib/api/admin-types";
import { fieldErrors, focusFirstError } from "@/lib/forms";
import { showSuccess } from "@/lib/notice";
import { AdminCard } from "../AdminCard";
import { useLeaveGuard } from "../LeaveGuard";

const t = en.admin.storeTab;
const PLATFORMS: AdminSocialPlatform[] = ["facebook", "instagram", "youtube", "linkedin", "tiktok", "whatsapp"];
const TEXTS = ["taglineBn", "taglineEn", "hotline", "whatsapp", "email", "addressBn", "addressEn"] as const;

type TextName = (typeof TEXTS)[number];
type Values = Record<TextName, string> & { social: Record<AdminSocialPlatform, string> };
type Errors = Partial<Record<TextName | AdminSocialPlatform, string>>;

function valuesOf(s: AdminStoreDetails): Values {
  const social = Object.fromEntries(PLATFORMS.map((p) => [p, s.socialLinks.find((l) => l.platform === p)?.url ?? ""])) as Record<AdminSocialPlatform, string>;
  return { ...(Object.fromEntries(TEXTS.map((k) => [k, s[k] ?? ""])) as Record<TextName, string>), social };
}

/** Settings › Store (AM-145). Not drawn: UI kit fields in the card style of PDF 21. */
export function StoreSettings() {
  const [saved, setSaved] = useState<AdminStoreDetails | null>(null);
  const [values, setValues] = useState<Values | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<AdminStoreDetails>("/admin/settings/store");
      setSaved(data);
      setValues(valuesOf(data));
      setErrors({});
      setSaveError(null);
      setFailed(null);
    } catch (err) {
      setFailed(adminErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    // The state changes only after the answer.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const dirty = useMemo(() => Boolean(saved && values && JSON.stringify(values) !== JSON.stringify(valuesOf(saved))), [saved, values]);
  const { question } = useLeaveGuard(dirty);

  function setText(k: TextName, v: string) {
    setValues((x) => (x ? { ...x, [k]: v } : x));
    setErrors((e) => ({ ...e, [k]: undefined }));
    setSaveError(null);
  }
  function setSocial(p: AdminSocialPlatform, v: string) {
    setValues((x) => (x ? { ...x, social: { ...x.social, [p]: v } } : x));
    setErrors((e) => ({ ...e, [p]: undefined }));
    setSaveError(null);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!values || busy) return;
    const form = e.currentTarget;
    const found: Errors = {};
    if (values.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) found.email = t.errors.email;
    const links = PLATFORMS.filter((p) => values.social[p].trim()).map((p) => ({ platform: p, url: values.social[p].trim() }));
    for (const l of links) if (!/^https:\/\/[^\s/]+\.[^\s]+$/i.test(l.url)) found[l.platform] = t.errors.https;
    setErrors(found);
    if (Object.keys(found).length > 0) return focusFirstError(form);

    setBusy(true);
    setSaveError(null);
    try {
      const body = { ...Object.fromEntries(TEXTS.map((k) => [k, values[k].trim() || null])), socialLinks: links };
      const { data } = await api.put<AdminStoreDetails>("/admin/settings/store", body);
      setSaved(data);
      // Shows what came back, e.g. WhatsApp as 01XXXXXXXXX.
      setValues(valuesOf(data));
      showSuccess(t.saved);
      void refreshShop().catch(() => undefined);
    } catch (err) {
      const byField = fieldErrors(err);
      const mine: Errors = {};
      for (const [path, message] of Object.entries(byField)) {
        const m = /^socialLinks\.(\d+)/.exec(path);
        if (m && links[Number(m[1])]) mine[links[Number(m[1])].platform] ??= message;
        else if ((TEXTS as readonly string[]).includes(path)) mine[path as TextName] = message;
      }
      if (Object.keys(mine).length > 0) {
        setErrors(mine);
        focusFirstError(form);
      } else setSaveError(adminErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function discard() {
    if (!saved) return;
    setValues(valuesOf(saved));
    setErrors({});
    setSaveError(null);
    showSuccess(t.discarded);
    void load();
  }

  if (failed && !values) {
    return (
      <div className="rounded-card border border-border bg-white p-4 md:p-5">
        <Alert tone="error">{failed}</Alert>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
          {en.account.tryAgain}
        </Button>
      </div>
    );
  }
  if (!values) {
    return (
      <p role="status" className="rounded-card border border-border bg-white py-16 text-center text-15 text-muted">
        {en.home.loading}
      </p>
    );
  }

  const body = "grid gap-4 px-4 pt-5 pb-6 md:grid-cols-2 md:gap-[23px] md:px-[27px] md:pt-[27px] md:pb-[27px]";
  return (
    <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-5 xl:gap-[30px]">
      <AdminCard title={t.details}>
        <div className={body}>
          <Textarea label={t.taglineBn} lang="bn" rows={2} maxLength={300} value={values.taglineBn} onChange={(e) => setText("taglineBn", e.target.value)} error={errors.taglineBn} />
          <Textarea
            label={t.taglineEn}
            rows={2}
            maxLength={300}
            value={values.taglineEn}
            onChange={(e) => setText("taglineEn", e.target.value)}
            hint={t.taglineHint}
            error={errors.taglineEn}
          />
          <Textarea label={t.addressBn} lang="bn" rows={2} maxLength={300} value={values.addressBn} onChange={(e) => setText("addressBn", e.target.value)} error={errors.addressBn} />
          <Textarea label={t.addressEn} rows={2} maxLength={300} value={values.addressEn} onChange={(e) => setText("addressEn", e.target.value)} error={errors.addressEn} />
        </div>
      </AdminCard>

      <AdminCard title={t.contact}>
        <div className={body}>
          <TextInput
            label={t.hotline}
            type="tel"
            autoComplete="off"
            maxLength={30}
            placeholder="09600-000000"
            value={values.hotline}
            onChange={(e) => setText("hotline", e.target.value)}
            hint={t.hotlineHint}
            error={errors.hotline}
          />
          <PhoneInput
            label={t.whatsapp}
            autoComplete="off"
            maxLength={20}
            placeholder="01700000000"
            value={values.whatsapp}
            onChange={(e) => setText("whatsapp", e.target.value)}
            hint={t.whatsappHint}
            error={errors.whatsapp}
          />
          <TextInput
            label={t.email}
            type="email"
            autoComplete="off"
            maxLength={120}
            value={values.email}
            onChange={(e) => setText("email", e.target.value)}
            error={errors.email}
            className="md:col-span-2"
          />
          <p className="-mt-1.5 text-13 text-muted md:col-span-2">{t.emptyHidden}</p>
        </div>
      </AdminCard>

      <AdminCard title={t.social}>
        <div className={body}>
          <p className="-mt-1 text-13 text-muted md:col-span-2">{t.socialHint}</p>
          {PLATFORMS.map((p) => (
            <TextInput
              key={p}
              label={t.platforms[p]}
              type="url"
              inputMode="url"
              autoComplete="off"
              maxLength={500}
              placeholder="https://"
              value={values.social[p]}
              onChange={(e) => setSocial(p, e.target.value)}
              error={errors[p]}
            />
          ))}
        </div>
      </AdminCard>

      {saveError ? <Alert tone="error">{saveError}</Alert> : null}
      <div className="flex flex-col-reverse gap-2.5 md:flex-row md:items-center md:justify-end md:gap-6">
        <Button variant="text" onClick={discard} disabled={busy || !dirty}>
          {t.discard}
        </Button>
        <Button type="submit" aria-busy={busy} disabled={busy} className="md:min-w-[184px]">
          {busy ? t.saving : t.save}
        </Button>
      </div>
      {question}
    </form>
  );
}
