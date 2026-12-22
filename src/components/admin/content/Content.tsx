"use client";

import Image from "next/image";
import { useCallback, useEffect, useState, type KeyboardEvent } from "react";
import { Eye, GripVertical, ImageIcon, Pencil, Plus } from "lucide-react";
import { Alert, Button, ButtonLink, StatusPill, Textarea, Toggle, type OrderStatus } from "@/components/ui";
import { en } from "@/i18n/en";
import { refreshShop } from "@/lib/actions/refresh-shop";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, isApiError } from "@/lib/api";
import type { AdminAnnouncement, AdminHeroSlide, AdminHomeSection, AdminSlideStatus } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { showSuccess } from "@/lib/notice";
import { useSortable } from "@/lib/sortable";
import { AdminCard } from "../AdminCard";
import { shortDay, validText } from "../coupons/offer-format";
import { SlideForm } from "./SlideForm";

const t = en.admin.content;
const MAX_SLIDES = 20;

/** Active green, Scheduled blue, Ended and Off grey (PDF 20). */
const pills: Record<AdminSlideStatus, OrderStatus> = { ACTIVE: "confirmed", SCHEDULED: "shipped", ENDED: "returned", OFF: "returned" };

/** "1–31 Dec", "Always", "15 Dec →" (PDF 20). */
function whenText(s: AdminHeroSlide): string {
  if (s.startsAt && !s.endsAt) return t.fromDay(shortDay(s.startsAt));
  return validText(s.startsAt, s.endsAt);
}

/** The shop drops its saved copy, so the home page shows the change at once. */
const refresh = () => void refreshShop().catch(() => undefined);

function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Banners & content (PDF 20, AM-135): hero slides, homepage sections and the announcement bar. */
export function Content() {
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 xl:mb-[27px]">
        <div>
          <h1 className="font-sans text-24 font-bold text-ink md:text-30">{t.title}</h1>
          <p className="mt-0.5 text-14 text-muted md:text-16">{t.subtitle}</p>
        </div>
        <ButtonLink
          href="/"
          target="_blank"
          rel="noopener"
          variant="outline"
          size="sm"
          aria-label={t.previewLabel}
          iconStart={<Eye size={16} strokeWidth={2} aria-hidden="true" />}
        >
          {t.preview}
        </ButtonLink>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,404px)] xl:gap-6">
        <Slides />
        <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-1 xl:gap-6">
          <Sections />
          <Announcement />
        </div>
      </div>
    </>
  );
}

/** Keyboard on a drag handle: ↑ and ↓ move the row by one place. */
function arrowMove(e: KeyboardEvent, index: number, total: number, move: (to: number) => void) {
  if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
  e.preventDefault();
  const to = index + (e.key === "ArrowUp" ? -1 : 1);
  if (to >= 0 && to < total) move(to);
}

/** Keeps the focus on the handle after its row moved. */
function focusHandle(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}

const handleClass = (dragging: boolean) =>
  cn(
    "inline-flex h-11 w-8 shrink-0 touch-none items-center justify-center rounded-sm text-subtle select-none hover:text-ink",
    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
    dragging ? "cursor-grabbing" : "cursor-grab",
  );

function Slides() {
  const [slides, setSlides] = useState<AdminHeroSlide[] | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminHeroSlide | "new" | null>(null);
  const [said, setSaid] = useState("");
  const [orderError, setOrderError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<AdminHeroSlide[]>("/admin/hero-slides");
      setSlides(data);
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

  async function move(id: number, to: number) {
    if (!slides) return;
    const from = slides.findIndex((s) => s.id === id);
    if (from < 0 || from === to) return;
    const next = moveItem(slides, from, to);
    const before = slides;
    setSlides(next);
    setOrderError(null);
    setSaid(t.moved(slides[from].headlineEn, to + 1, next.length));
    try {
      await api.put("/admin/hero-slides/order", { ids: next.map((s) => s.id) });
      refresh();
    } catch (err) {
      setSlides(before);
      setOrderError(isApiError(err) && err.status === 409 ? t.orderStale : adminErrorMessage(err));
      void load();
    }
  }

  const { start, styleOf, draggedId } = useSortable((id, to) => void move(id, to));
  const full = (slides?.length ?? 0) >= MAX_SLIDES;
  const add = () => setEditing("new");

  return (
    <AdminCard
      title={t.slides}
      action={
        <Button size="sm" iconStart={<Plus size={16} strokeWidth={2.25} aria-hidden="true" />} onClick={add} disabled={!slides || full}>
          {t.addSlide}
        </Button>
      }
    >
      <div className="flex flex-col gap-4 p-4 md:p-[27px] md:pt-[27px]">
        {failed ? (
          <div>
            <Alert tone="error">{failed}</Alert>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
              {en.account.tryAgain}
            </Button>
          </div>
        ) : !slides ? (
          <p role="status" className="py-10 text-center text-15 text-muted">
            {en.home.loading}
          </p>
        ) : (
          <>
            {orderError ? <Alert tone="error">{orderError}</Alert> : null}
            {slides.length === 0 ? <p className="py-4 text-center text-15 text-muted">{t.noSlides}</p> : null}
            <ul aria-label={t.slides} className="flex flex-col gap-4">
              {slides.map((s, i) => (
                <li
                  key={s.id}
                  data-sort={s.id}
                  style={styleOf(s.id)}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border border-border bg-white py-4 pr-3 pl-1.5 md:gap-3 md:pr-[17px] md:pl-3",
                    draggedId === s.id && "shadow-toast",
                  )}
                >
                  <button
                    type="button"
                    id={`slide-handle-${s.id}`}
                    aria-label={t.move(s.headlineEn)}
                    onPointerDown={start}
                    onKeyDown={(e) => arrowMove(e, i, slides.length, (to) => void move(s.id, to).then(() => focusHandle(`slide-handle-${s.id}`)))}
                    className={handleClass(draggedId !== null)}
                  >
                    <GripVertical size={16} strokeWidth={1.5} aria-hidden="true" />
                  </button>
                  <div className="flex min-w-0 flex-1 flex-col gap-3 md:flex-row md:items-center md:gap-5">
                    <span className="relative block aspect-[5/2] w-full shrink-0 md:aspect-[5/3] overflow-hidden rounded-md bg-sand md:w-[176px] xl:w-[210px]">
                      <Image src={s.desktopImageUrl} alt="" fill sizes="(min-width: 1280px) 210px, (min-width: 768px) 176px, 90vw" className="object-cover" />
                    </span>
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p lang="bn" className="text-16 leading-6 font-bold break-words text-ink md:text-18">
                          {s.headlineBn}
                        </p>
                        <p className="mt-1 text-14 leading-[22px] break-words text-muted md:text-15">
                          {s.linkUrl ? t.linksTo(s.linkUrl) : t.noLink} · {whenText(s)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2 md:flex-row md:items-center md:gap-5">
                        <StatusPill status={pills[s.status]} label={t.statuses[s.status]} />
                        <button
                          type="button"
                          aria-label={t.edit(s.headlineEn)}
                          onClick={() => setEditing(s)}
                          className="relative inline-flex size-[38px] items-center justify-center rounded-md border border-border bg-white text-ink before:absolute before:-inset-[3px] hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          <Pencil size={15} strokeWidth={2} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={add}
              disabled={full}
              className="flex min-h-[120px] flex-col items-center justify-center gap-2.5 rounded-lg border-2 border-dashed border-line bg-peach-25 px-4 py-5 text-center text-14 text-muted hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed md:text-15"
            >
              <ImageIcon size={22} strokeWidth={1.75} aria-hidden="true" className="text-ink" />
              {full ? t.maxSlides : t.uploadBox}
            </button>
          </>
        )}
        <p role="status" className="sr-only">
          {said}
        </p>
      </div>
      {editing ? (
        <SlideForm
          slide={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(_, created) => {
            setEditing(null);
            showSuccess(created ? t.slide.created : t.slide.saved);
            refresh();
            void load();
          }}
        />
      ) : null}
    </AdminCard>
  );
}

function Sections() {
  const [sections, setSections] = useState<AdminHomeSection[] | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [said, setSaid] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<AdminHomeSection[]>("/admin/home-sections");
      setSections(data);
      setFailed(null);
    } catch (err) {
      setFailed(adminErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function save(next: AdminHomeSection[], message: string, toast: boolean) {
    const before = sections;
    setSections(next);
    setSaveError(null);
    setSaid(message);
    try {
      await api.put("/admin/home-sections", { sections: next });
      refresh();
      if (toast) showSuccess(message);
    } catch (err) {
      setSections(before);
      setSaveError(adminErrorMessage(err));
    }
  }

  function move(key: string, to: number) {
    if (!sections) return Promise.resolve();
    const from = sections.findIndex((s) => s.key === key);
    if (from < 0 || from === to) return Promise.resolve();
    return save(moveItem(sections, from, to), t.moved(t.sectionNames[sections[from].key], to + 1, sections.length), false);
  }

  // useSortable works with number ids: the place in the list stands for the section.
  const { start, styleOf, draggedId } = useSortable((index, to) => {
    if (sections?.[index]) void move(sections[index].key, to);
  });

  return (
    <AdminCard title={t.sections}>
      <div className="px-4 pt-2.5 pb-4 md:px-[27px] md:pb-[27px]">
        {failed ? (
          <div className="pt-3">
            <Alert tone="error">{failed}</Alert>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
              {en.account.tryAgain}
            </Button>
          </div>
        ) : !sections ? (
          <p role="status" className="py-10 text-center text-15 text-muted">
            {en.home.loading}
          </p>
        ) : (
          <>
            {saveError ? (
              <Alert tone="error" className="my-2">
                {saveError}
              </Alert>
            ) : null}
            <ul aria-label={t.sections}>
              {sections.map((s, i) => {
                const name = t.sectionNames[s.key];
                return (
                  <li
                    key={s.key}
                    data-sort={i}
                    style={styleOf(i)}
                    className={cn("flex min-h-[60px] items-center gap-1 border-b border-border bg-white", draggedId === i && "shadow-toast")}
                  >
                    <button
                      type="button"
                      id={`section-handle-${s.key}`}
                      aria-label={t.move(name)}
                      onPointerDown={start}
                      onKeyDown={(e) => arrowMove(e, i, sections.length, (to) => void move(s.key, to).then(() => focusHandle(`section-handle-${s.key}`)))}
                      className={cn(handleClass(draggedId !== null), "-ml-2.5 w-7")}
                    >
                      <GripVertical size={14} strokeWidth={1.5} aria-hidden="true" />
                    </button>
                    <span className="min-w-0 flex-1 text-15 break-words text-ink md:text-16">{name}</span>
                    <Toggle
                      checked={s.enabled}
                      onCheckedChange={(enabled) =>
                        void save(
                          sections.map((x) => (x.key === s.key ? { ...x, enabled } : x)),
                          enabled ? t.sectionOn(name) : t.sectionOff(name),
                          true,
                        )
                      }
                      label={<span className="sr-only">{t.sectionShown(name)}</span>}
                      className="relative before:absolute before:-inset-x-1 before:-inset-y-[11px]"
                    />
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <p role="status" className="sr-only">
          {said}
        </p>
      </div>
    </AdminCard>
  );
}

function Announcement() {
  const [saved, setSaved] = useState<AdminAnnouncement | null>(null);
  const [values, setValues] = useState<AdminAnnouncement>({ textBn: "", textEn: "", isActive: true });
  const [failed, setFailed] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<AdminAnnouncement>("/admin/announcement-bar");
      setSaved(data);
      setValues({ textBn: data.textBn ?? "", textEn: data.textEn ?? "", isActive: data.isActive });
      setFailed(null);
    } catch (err) {
      setFailed(adminErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function update() {
    if (busy) return;
    setBusy(true);
    setSaveError(null);
    try {
      const { data } = await api.put<AdminAnnouncement>("/admin/announcement-bar", {
        textBn: values.textBn?.trim() || null,
        textEn: values.textEn?.trim() || null,
        isActive: values.isActive,
      });
      setSaved(data);
      setValues({ textBn: data.textBn ?? "", textEn: data.textEn ?? "", isActive: data.isActive });
      showSuccess(t.announcementSaved);
      refresh();
    } catch (err) {
      setSaveError(adminErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminCard title={t.announcement}>
      <div className="flex flex-col gap-4 p-4 md:p-[27px]">
        {failed ? (
          <div>
            <Alert tone="error">{failed}</Alert>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
              {en.account.tryAgain}
            </Button>
          </div>
        ) : !saved ? (
          <p role="status" className="py-6 text-center text-15 text-muted">
            {en.home.loading}
          </p>
        ) : (
          <form
            noValidate
            aria-busy={busy}
            onSubmit={(e) => {
              e.preventDefault();
              void update();
            }}
            className="flex flex-col gap-4"
          >
            <Textarea
              label={<span className="sr-only">{t.textBn}</span>}
              lang="bn"
              rows={2}
              maxLength={300}
              value={values.textBn ?? ""}
              onChange={(e) => setValues((v) => ({ ...v, textBn: e.target.value }))}
              className="[&>label]:mb-0 [&_textarea]:text-16"
            />
            <Textarea
              label={t.textEn}
              rows={2}
              maxLength={300}
              value={values.textEn ?? ""}
              onChange={(e) => setValues((v) => ({ ...v, textEn: e.target.value }))}
            />
            <div>
              <Toggle checked={values.isActive} onCheckedChange={(isActive) => setValues((v) => ({ ...v, isActive }))} label={t.announcementOn} />
              <p className="mt-1 text-13 text-muted">{t.announcementHint}</p>
            </div>
            {saveError ? <Alert tone="error">{saveError}</Alert> : null}
            <Button type="submit" variant="outline" fullWidth aria-busy={busy} disabled={busy}>
              {busy ? t.updating : t.update}
            </Button>
          </form>
        )}
      </div>
    </AdminCard>
  );
}
