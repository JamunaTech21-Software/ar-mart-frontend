"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { ImageIcon } from "lucide-react";
import { categoryIcon, categoryIconNames } from "@/components/catalog/CategoryIcon";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { IMAGE_TYPES, imageProblem, uploadImage } from "@/lib/admin-uploads";
import { cn } from "@/lib/cn";

const t = en.admin.categories.picture;

/** A category has an image or an icon, not both. */
export type Picture = { kind: "image"; path: string; url: string } | { kind: "icon"; icon: string };

type PictureFieldProps = {
  value: Picture | null;
  onChange: (value: Picture | null) => void;
  /** The form waits until the image has arrived. */
  onBusyChange: (busy: boolean) => void;
  error?: string;
};

const link = "relative underline decoration-border-strong underline-offset-2 hover:text-primary before:absolute before:-inset-x-1 before:-inset-y-2.5";

/**
 * "Square image or pick an icon" (PDF 17). An image can also be dropped on the field. The PDF does not draw
 * the list of icons, nor the field with something in it.
 */
export function PictureField({ value, onChange, onBusyChange, error }: PictureFieldProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  const [picking, setPicking] = useState(false);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const message = problem ?? error;

  useEffect(() => () => abort.current?.abort(), []);

  function working(next: boolean) {
    setBusy(next);
    onBusyChange(next);
  }

  async function take(file: File | undefined) {
    if (!file || busy) return;
    const wrong = imageProblem(file, "categories");
    setProblem(wrong);
    if (wrong) return;
    setPicking(false);
    working(true);
    const mine = new AbortController();
    abort.current = mine;
    try {
      const { path, url } = await uploadImage(file, "categories", mine.signal);
      if (!mine.signal.aborted) onChange({ kind: "image", path, url });
    } catch (err) {
      if (!mine.signal.aborted) setProblem(adminErrorMessage(err));
    } finally {
      if (!mine.signal.aborted) working(false);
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
        {t.label}
      </p>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={cn(
          "flex min-h-[86px] flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed bg-cream px-3 py-3 text-14 text-muted",
          message ? "border-error" : over ? "border-primary" : "border-line",
        )}
      >
        {busy ? (
          <p role="status">{t.uploading}</p>
        ) : value ? (
          <>
            <Preview value={value} />
            <p className="flex flex-wrap justify-center gap-x-4">
              <button type="button" onClick={() => inputRef.current?.click()} className={link}>
                {t.otherImage}
              </button>
              <button type="button" aria-expanded={picking} onClick={() => setPicking(!picking)} className={link}>
                {t.otherIcon}
              </button>
              <button type="button" onClick={() => onChange(null)} className={link}>
                {t.remove}
              </button>
            </p>
          </>
        ) : (
          <>
            <ImageIcon size={20} strokeWidth={1.75} aria-hidden="true" />
            <p>
              <button type="button" onClick={() => inputRef.current?.click()} className={link}>
                {t.image}
              </button>{" "}
              {en.auth.or}{" "}
              <button type="button" aria-expanded={picking} onClick={() => setPicking(!picking)} className={link}>
                {t.icon}
              </button>
            </p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={IMAGE_TYPES.join(",")}
          hidden
          onChange={(e) => {
            void take(e.target.files?.[0]);
            // The same file can be chosen again.
            e.target.value = "";
          }}
        />
      </div>
      {message ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-13 text-error">
          {message}
        </p>
      ) : null}
      {picking && !busy ? (
        <ul aria-label={t.icons} className="mt-2.5 flex flex-wrap gap-2">
          {categoryIconNames.map((name) => {
            const { Icon } = categoryIcon(name);
            const chosen = value?.kind === "icon" && value.icon === name;
            return (
              <li key={name}>
                <button
                  type="button"
                  aria-label={t.names[name]}
                  title={t.names[name]}
                  aria-pressed={chosen}
                  onClick={() => {
                    setProblem(null);
                    onChange({ kind: "icon", icon: name });
                    setPicking(false);
                  }}
                  className={cn(
                    "inline-flex size-11 items-center justify-center rounded-md border",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    chosen ? "border-primary bg-green-50 text-primary" : "border-border bg-white text-ink hover:border-primary",
                  )}
                >
                  <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

/** Round, as on the category tiles of the shop (PDF 28). */
function Preview({ value }: { value: Picture }) {
  if (value.kind === "image") {
    return (
      <span className="relative size-13 overflow-hidden rounded-pill bg-sand">
        <Image src={value.url} alt={t.chosenImage} fill sizes="52px" className="object-cover" />
      </span>
    );
  }
  const { Icon, tint } = categoryIcon(value.icon);
  return (
    <span
      className={cn(
        "flex size-13 items-center justify-center rounded-pill",
        tint === "green" ? "bg-green-50 text-primary" : "bg-peach-50 text-rust",
      )}
    >
      <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}
