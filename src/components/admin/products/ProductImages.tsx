"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ImageIcon, X } from "lucide-react";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import type { AdminProductImage } from "@/lib/api/admin-types";
import { IMAGE_TYPES, imageProblem, uploadImage } from "@/lib/admin-uploads";
import { cn } from "@/lib/cn";
import { useSortableGrid } from "@/lib/sortable-grid";
import { AdminCard } from "../AdminCard";

const t = en.admin.products.form.images;
const MAX_IMAGES = 10;
const MIN_SIDE = 800;

type Upload = { key: number; percent: number };

type ProductImagesProps = {
  images: AdminProductImage[];
  onChange: (change: (images: AdminProductImage[]) => AdminProductImage[]) => void;
  /** The form waits until all images have arrived. */
  onBusyChange: (busy: boolean) => void;
  error?: string;
};

/** A warning only: the shop can show every image, but square and large ones look best. */
async function sizeWarning(file: File): Promise<string | null> {
  try {
    const { width, height } = await createImageBitmap(file);
    return width !== height || width < MIN_SIDE ? t.warning(file.name, width, height) : null;
  } catch {
    return null;
  }
}

/** Drop, browse, reorder and remove the images of a product; the first is the main one (PDF 16). */
export function ProductImages({ images, onChange, onBusyChange, error }: ProductImagesProps) {
  const input = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  const queue = useRef(Promise.resolve());
  const count = useRef(0);
  const waiting = useRef(0);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [over, setOver] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<Record<string, string>>({});
  const [moved, setMoved] = useState("");
  const { start, styleOf } = useSortableGrid(move);

  useEffect(() => {
    const mine = new AbortController();
    abort.current = mine;
    return () => mine.abort();
  }, []);

  function move(from: number, to: number) {
    onChange((now) => {
      const next = [...now];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
    setMoved(t.moved(to + 1, images.length));
  }

  function take(files: File[]) {
    if (files.length === 0) return;
    const wrong: string[] = [];
    const good = files.filter((file) => {
      const problem = imageProblem(file, "products");
      if (problem) wrong.push(`${file.name}: ${problem}`);
      return !problem;
    });
    const room = MAX_IMAGES - images.length - waiting.current;
    if (good.length > room) wrong.push(t.tooMany(MAX_IMAGES));
    setProblems(wrong);
    // One after the other: on a slow connection the first images are ready sooner.
    for (const file of good.slice(0, Math.max(0, room))) {
      const key = ++count.current;
      waiting.current++;
      onBusyChange(true);
      setUploads((now) => [...now, { key, percent: 0 }]);
      queue.current = queue.current.then(() => send(file, key));
    }
  }

  async function send(file: File, key: number) {
    const signal = abort.current?.signal;
    if (signal?.aborted) return;
    try {
      const [{ path, url }, warning] = await Promise.all([
        uploadImage(file, "products", signal, (percent) =>
          setUploads((now) => now.map((u) => (u.key === key ? { key, percent } : u))),
        ),
        sizeWarning(file),
      ]);
      if (signal?.aborted) return;
      if (warning) setWarnings((now) => ({ ...now, [path]: warning }));
      onChange((now) => [...now, { path, url }]);
    } catch (err) {
      if (signal?.aborted) return;
      setProblems((now) => [...now, `${file.name}: ${adminErrorMessage(err)}`]);
    }
    setUploads((now) => now.filter((u) => u.key !== key));
    if (--waiting.current === 0) onBusyChange(false);
  }

  function onKey(e: KeyboardEvent, i: number) {
    const to = e.key === "ArrowLeft" ? i - 1 : e.key === "ArrowRight" ? i + 1 : -1;
    if (to < 0 || to >= images.length) return;
    e.preventDefault();
    move(i, to);
  }

  const messages = [...(error ? [error] : []), ...problems];

  return (
    <AdminCard title={t.title} action={<p className="text-13 text-muted">{t.advice}</p>}>
      <div className="p-4 md:p-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            take([...e.dataTransfer.files]);
          }}
          className={cn(
            "flex min-h-[137px] flex-col items-center justify-center rounded-lg border-2 border-dashed bg-cream p-4 text-center text-14 text-muted",
            messages.length > 0 ? "border-error" : over ? "border-primary" : "border-line",
          )}
        >
          <ImageIcon size={24} strokeWidth={1.75} aria-hidden="true" className="mb-3" />
          <p>
            <span className="font-semibold text-ink">{t.drop}</span> {en.auth.or}{" "}
            <button
              type="button"
              aria-invalid={messages.length > 0 ? true : undefined}
              onClick={() => input.current?.click()}
              className="relative text-primary before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline"
            >
              {t.browse}
            </button>
          </p>
          <p className="text-13">{t.types}</p>
          <input
            ref={input}
            type="file"
            multiple
            accept={IMAGE_TYPES.join(",")}
            hidden
            onChange={(e) => {
              take([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
        </div>

        {messages.length > 0 ? (
          <div role="alert" className="mt-1.5 text-13 break-words text-error">
            {messages.map((text, i) => (
              <p key={i}>{text}</p>
            ))}
          </div>
        ) : null}

        {images.length > 0 || uploads.length > 0 ? (
          <ul aria-label={t.title} className="relative mt-3 flex flex-wrap gap-2.5">
            {images.map((image, i) => (
              <li key={image.path} data-tile style={styleOf(i)} className="relative size-18">
                <button
                  type="button"
                  aria-label={t.image(i + 1, images.length)}
                  title={i === 0 ? t.main : undefined}
                  onPointerDown={start}
                  onKeyDown={(e) => onKey(e, i)}
                  className={cn(
                    "relative size-full cursor-grab touch-none overflow-hidden rounded-md border-2 bg-sand active:cursor-grabbing",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    i === 0 ? "border-primary" : "border-border",
                  )}
                >
                  <Image src={image.url} alt="" fill sizes="72px" draggable={false} className="object-cover" />
                </button>
                <button
                  type="button"
                  aria-label={t.remove(i + 1)}
                  onClick={() => onChange((now) => now.filter((x) => x.path !== image.path))}
                  className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-pill border border-border bg-white text-ink before:absolute before:-inset-1.5 hover:text-red focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <X size={12} strokeWidth={2.25} aria-hidden="true" />
                </button>
              </li>
            ))}
            {uploads.map((u) => (
              <li
                key={u.key}
                className="flex size-18 flex-col items-center justify-center gap-1.5 rounded-md border-2 border-border bg-sand px-2 text-13 text-muted"
              >
                <span>{`${u.percent}%`}</span>
                <progress
                  aria-label={t.uploading}
                  value={u.percent}
                  max={100}
                  className="h-1 w-full appearance-none overflow-hidden rounded-pill [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-border [&::-webkit-progress-value]:bg-primary"
                />
              </li>
            ))}
          </ul>
        ) : null}
        <p aria-live="polite" className="sr-only">
          {moved}
        </p>
        {images
          .filter((image) => warnings[image.path])
          .map((image) => (
            <p key={image.path} className="mt-1.5 text-13 break-words text-warning-text">
              {warnings[image.path]}
            </p>
          ))}
      </div>
    </AdminCard>
  );
}
