"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type DragEvent, type FormEvent } from "react";
import { ImageIcon } from "lucide-react";
import { Alert, Button, Modal, TextInput, Toggle } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api } from "@/lib/api";
import type { AdminHeroSlide } from "@/lib/api/admin-types";
import { IMAGE_TYPES, imageProblem, uploadImage } from "@/lib/admin-uploads";
import { cn } from "@/lib/cn";
import { fieldErrors, focusFirstError } from "@/lib/forms";
import { dhakaDay, endOfDay, startOfDay } from "../coupons/offer-format";

const t = en.admin.content.slide;

type Picture = { path: string; url: string } | null;
type Values = {
  desktop: Picture;
  mobile: Picture;
  headlineBn: string;
  headlineEn: string;
  subtitleBn: string;
  subtitleEn: string;
  ctaLabelBn: string;
  ctaLabelEn: string;
  linkUrl: string;
  startsOn: string;
  endsOn: string;
  isActive: boolean;
};
type Name = "desktopImagePath" | "mobileImagePath" | "headlineBn" | "headlineEn" | "linkUrl" | "startsAt" | "endsAt";
type Errors = Partial<Record<Name, string>>;

const EMPTY: Values = {
  desktop: null,
  mobile: null,
  headlineBn: "",
  headlineEn: "",
  subtitleBn: "",
  subtitleEn: "",
  ctaLabelBn: "",
  ctaLabelEn: "",
  linkUrl: "",
  startsOn: "",
  endsOn: "",
  isActive: true,
};

function valuesOf(s: AdminHeroSlide): Values {
  return {
    desktop: { path: s.desktopImagePath, url: s.desktopImageUrl },
    mobile: { path: s.mobileImagePath, url: s.mobileImageUrl },
    headlineBn: s.headlineBn,
    headlineEn: s.headlineEn,
    subtitleBn: s.subtitleBn ?? "",
    subtitleEn: s.subtitleEn ?? "",
    ctaLabelBn: s.ctaLabelBn ?? "",
    ctaLabelEn: s.ctaLabelEn ?? "",
    linkUrl: s.linkUrl ?? "",
    startsOn: s.startsAt ? dhakaDay(s.startsAt) : "",
    endsOn: s.endsAt ? dhakaDay(s.endsAt) : "",
    isActive: s.isActive,
  };
}

const bodyOf = (v: Values) => ({
  desktopImagePath: v.desktop?.path ?? "",
  mobileImagePath: v.mobile?.path ?? "",
  headlineBn: v.headlineBn.trim(),
  headlineEn: v.headlineEn.trim(),
  subtitleBn: v.subtitleBn.trim() || null,
  subtitleEn: v.subtitleEn.trim() || null,
  ctaLabelBn: v.ctaLabelBn.trim() || null,
  ctaLabelEn: v.ctaLabelEn.trim() || null,
  linkUrl: v.linkUrl.trim() || null,
  startsAt: v.startsOn ? startOfDay(v.startsOn) : null,
  endsAt: v.endsOn ? endOfDay(v.endsOn) : null,
  isActive: v.isActive,
});

type SlideFormProps = {
  /** null: a new slide. */
  slide: AdminHeroSlide | null;
  onSaved: (slide: AdminHeroSlide, created: boolean) => void;
  onClose: () => void;
};

/** The slide form is not drawn in PDF 20: a dialog from the UI kit, with both pictures on top. */
export function SlideForm({ slide, onSaved, onClose }: SlideFormProps) {
  const [values, setValues] = useState<Values>(() => (slide ? valuesOf(slide) : EMPTY));
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [uploads, setUploads] = useState(0);
  const [busy, setBusy] = useState(false);

  function change(next: Partial<Values>, field?: Name) {
    setValues((v) => ({ ...v, ...next }));
    if (field) setErrors((e) => ({ ...e, [field]: undefined }));
    setFailure(null);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    if (uploads > 0) return setFailure(t.errors.uploading);
    const v = values;
    const found: Errors = {
      desktopImagePath: v.desktop ? undefined : t.errors.picture,
      mobileImagePath: v.mobile ? undefined : t.errors.picture,
      headlineBn: v.headlineBn.trim() ? undefined : t.errors.headline,
      headlineEn: v.headlineEn.trim() ? undefined : t.errors.headline,
      linkUrl: !v.linkUrl.trim() || /^(\/\S*|https:\/\/\S+)$/.test(v.linkUrl.trim()) ? undefined : t.errors.link,
      endsAt: v.startsOn && v.endsOn && v.endsOn < v.startsOn ? t.errors.endBeforeStart : undefined,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return focusFirstError(form);

    const body: Record<string, unknown> = bodyOf(v);
    let send = body;
    if (slide) {
      const before: Record<string, unknown> = bodyOf(valuesOf(slide));
      send = Object.fromEntries(Object.entries(body).filter(([k, x]) => x !== before[k]));
      if (Object.keys(send).length === 0) return onClose();
    }
    setBusy(true);
    setFailure(null);
    try {
      const { data } = slide ? await api.patch<AdminHeroSlide>(`/admin/hero-slides/${slide.id}`, send) : await api.post<AdminHeroSlide>("/admin/hero-slides", send);
      onSaved(data, !slide);
    } catch (err) {
      setBusy(false);
      const byField = fieldErrors(err) as Errors;
      if (Object.keys(byField).length > 0) {
        setErrors(byField);
        return focusFirstError(form);
      }
      setFailure(adminErrorMessage(err));
    }
  }

  const optional = (label: string) => (
    <>
      {label} <span className="font-normal text-muted">({t.optional})</span>
    </>
  );

  return (
    <Modal title={slide ? t.editTitle : t.newTitle} onClose={onClose} busy={busy} wide>
      <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-4">
        <div className="grid gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
          <SlidePicture
            label={t.desktop}
            size={t.desktopSize}
            wide
            value={values.desktop}
            onChange={(desktop) => change({ desktop }, "desktopImagePath")}
            onBusy={(on) => setUploads((n) => n + (on ? 1 : -1))}
            error={errors.desktopImagePath}
          />
          <SlidePicture
            label={t.mobile}
            size={t.mobileSize}
            value={values.mobile}
            onChange={(mobile) => change({ mobile }, "mobileImagePath")}
            onBusy={(on) => setUploads((n) => n + (on ? 1 : -1))}
            error={errors.mobileImagePath}
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput
            label={t.headlineBn}
            lang="bn"
            required
            maxLength={200}
            value={values.headlineBn}
            onChange={(e) => change({ headlineBn: e.target.value }, "headlineBn")}
            error={errors.headlineBn}
          />
          <TextInput
            label={t.headlineEn}
            required
            maxLength={200}
            value={values.headlineEn}
            onChange={(e) => change({ headlineEn: e.target.value }, "headlineEn")}
            error={errors.headlineEn}
          />
          <TextInput label={optional(t.subtitleBn)} lang="bn" maxLength={300} value={values.subtitleBn} onChange={(e) => change({ subtitleBn: e.target.value })} />
          <TextInput label={optional(t.subtitleEn)} maxLength={300} value={values.subtitleEn} onChange={(e) => change({ subtitleEn: e.target.value })} />
          <TextInput label={optional(t.ctaBn)} lang="bn" maxLength={60} value={values.ctaLabelBn} onChange={(e) => change({ ctaLabelBn: e.target.value })} />
          <TextInput label={optional(t.ctaEn)} maxLength={60} value={values.ctaLabelEn} onChange={(e) => change({ ctaLabelEn: e.target.value })} />
        </div>
        <TextInput
          label={optional(t.link)}
          autoComplete="off"
          placeholder="/category/spices"
          maxLength={500}
          value={values.linkUrl}
          onChange={(e) => change({ linkUrl: e.target.value }, "linkUrl")}
          hint={t.linkHint}
          error={errors.linkUrl}
        />
        <div className="grid grid-cols-2 gap-3 md:gap-4">
          <TextInput type="date" label={t.starts} value={values.startsOn} onChange={(e) => change({ startsOn: e.target.value }, "startsAt")} error={errors.startsAt} />
          <TextInput
            type="date"
            label={t.ends}
            min={values.startsOn || undefined}
            value={values.endsOn}
            onChange={(e) => change({ endsOn: e.target.value }, "endsAt")}
            error={errors.endsAt}
          />
          <p className="col-span-full -mt-1.5 text-13 text-muted">{t.datesHint}</p>
        </div>
        {slide ? (
          <div>
            <Toggle checked={values.isActive} onCheckedChange={(isActive) => change({ isActive })} label={t.active} />
            <p className="mt-1 text-13 text-muted">{t.activeHint}</p>
          </div>
        ) : null}
        {failure ? <Alert tone="error">{failure}</Alert> : null}
        <div className="flex flex-col-reverse gap-2.5 md:flex-row md:justify-end">
          <Button variant="text" onClick={onClose} disabled={busy}>
            {t.cancel}
          </Button>
          <Button type="submit" aria-busy={busy} disabled={busy}>
            {busy ? t.saving : slide ? t.save : t.create}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

type SlidePictureProps = {
  label: string;
  size: string;
  wide?: boolean;
  value: Picture;
  onChange: (value: Picture) => void;
  onBusy: (busy: boolean) => void;
  error?: string;
};

/** Upload box of one picture; a file can also be dropped on it. */
function SlidePicture({ label, size, wide = false, value, onChange, onBusy, error }: SlidePictureProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  const [percent, setPercent] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const message = problem ?? error;

  useEffect(() => () => abort.current?.abort(), []);

  async function take(file: File | undefined) {
    if (!file || percent !== null) return;
    const wrong = imageProblem(file, "banners");
    setProblem(wrong);
    if (wrong) return;
    const mine = new AbortController();
    abort.current = mine;
    setPercent(0);
    onBusy(true);
    try {
      const { path, url } = await uploadImage(file, "banners", mine.signal, setPercent);
      if (!mine.signal.aborted) onChange({ path, url });
    } catch (err) {
      if (!mine.signal.aborted) setProblem(adminErrorMessage(err));
    } finally {
      if (!mine.signal.aborted) {
        setPercent(null);
        onBusy(false);
      }
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    void take(e.dataTransfer.files[0]);
  }

  return (
    <div role="group" aria-labelledby={`${id}-label`} aria-describedby={message ? `${id}-error` : undefined}>
      <p id={`${id}-label`} className="mb-2 text-15 font-semibold text-ink">
        {label} <span className="font-normal text-muted">· {size}</span>
      </p>
      <div
        data-error={error ? "" : undefined}
        tabIndex={error ? -1 : undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={cn(
          "relative flex flex-col items-center justify-center gap-1.5 overflow-hidden rounded-lg border-2 border-dashed bg-cream p-3 text-center text-14 text-muted",
          wide ? "aspect-[5/2]" : "aspect-square max-md:aspect-[5/2]",
          message ? "border-error" : over ? "border-primary" : "border-line",
        )}
      >
        {value && percent === null ? (
          <Image src={value.url} alt={t.picture(label)} fill sizes="(min-width: 768px) 420px, 100vw" className="object-cover" />
        ) : null}
        {percent !== null ? (
          <p role="status" className="relative">
            {t.uploading(percent)}
          </p>
        ) : (
          <div className={cn("relative flex flex-col items-center gap-1", value && "rounded-md bg-white/90 px-3 py-1.5")}>
            {value ? null : <ImageIcon size={20} strokeWidth={1.75} aria-hidden="true" />}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="font-semibold text-primary underline decoration-border-strong underline-offset-2 hover:text-forest"
            >
              {value ? t.replace : t.choose}
            </button>
            {value ? null : <span className="text-13 max-md:hidden">{t.drop}</span>}
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={IMAGE_TYPES.join(",")}
          hidden
          onChange={(e) => {
            void take(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {message ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-13 text-error">
          {message}
        </p>
      ) : null}
    </div>
  );
}
