"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Info } from "lucide-react";
import { Alert } from "@/components/ui";
import { en } from "@/i18n/en";
import type { ProductImportReport } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";

const t = en.admin.products.transfer;
/** A file can have 2,000 rows. */
const FIRST = 100;

/** What an import would do: errors by row and column, new products and changes. Nothing is saved yet (AM-105). */
export function ImportReport({ fileName, report }: { fileName: string; report: ProductImportReport }) {
  const { newProducts, changes, unchangedRows, errors, token } = report;
  const top = useRef<HTMLParagraphElement>(null);

  // The button that was used is gone; the result is read out from here.
  useEffect(() => top.current?.focus(), [report]);

  const counts = [
    { label: t.counts.new, value: newProducts.length },
    { label: t.counts.changed, value: changes.length },
    { label: t.counts.unchanged, value: unchangedRows },
    { label: t.counts.errors, value: errors.length, bad: errors.length > 0 },
  ];
  return (
    <>
      <p ref={top} tabIndex={-1} className="text-15 break-words text-ink outline-none">
        <strong className="font-semibold">{fileName}</strong>
      </p>
      <dl className="mt-3 grid grid-cols-2 gap-2.5 md:grid-cols-4">
        {counts.map(({ label, value, bad }) => (
          <div
            key={label}
            className={cn("flex flex-col-reverse rounded-lg border px-3.5 py-2.5", bad ? "border-error bg-error-bg" : "border-border")}
          >
            <dt className={cn("text-13", bad ? "text-error-text" : "text-muted")}>{label}</dt>
            <dd className={cn("font-display text-20 font-bold", bad ? "text-error" : "text-ink")}>{value}</dd>
          </div>
        ))}
      </dl>
      <Alert
        tone={errors.length > 0 ? "error" : "info"}
        icon={errors.length > 0 ? undefined : <Info size={18} strokeWidth={2} aria-hidden="true" />}
        className="mt-4"
      >
        {errors.length > 0 ? t.hasErrors : token ? t.notSaved : t.nothing}
      </Alert>

      {errors.length > 0 ? (
        <Rows
          title={t.errorsTitle}
          items={errors.map((e) => (
            <>
              <strong className="font-semibold">{t.place(e.row, e.column)}</strong> {e.message}
            </>
          ))}
        />
      ) : null}
      {newProducts.length > 0 ? (
        <Rows
          title={t.newTitle}
          hint={t.newHint}
          items={newProducts.map((p) => (
            <>
              <strong className="font-semibold">{p.nameEn || p.nameBn}</strong>
              <span className="block text-13 text-muted">{p.skus.join(", ")}</span>
            </>
          ))}
        />
      ) : null}
      {changes.length > 0 ? (
        <Rows
          title={t.changesTitle}
          items={changes.map((c) => (
            <>
              <strong className="font-semibold">{c.product}</strong>
              <span className="text-13 text-muted">
                {" "}
                · {c.sku} · {t.row(c.row)}
                {c.isNewSize ? ` · ${t.newSize}` : ""}
              </span>
              <ul>
                {c.fields.map((f) => (
                  <li key={f.column}>
                    {f.column}: {f.from ? <span className="text-muted">{f.from} → </span> : null}
                    <span className="font-semibold">{f.to || t.empty}</span>
                  </li>
                ))}
              </ul>
            </>
          ))}
        />
      ) : null}
    </>
  );
}

/** A list with its own scroll bar, so the buttons below stay near. */
function Rows({ title, hint, items }: { title: string; hint?: string; items: ReactNode[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, FIRST);
  return (
    <section className="mt-4">
      <h3 className="font-sans text-15 font-bold text-ink">{title}</h3>
      {hint ? <p className="text-13 text-muted">{hint}</p> : null}
      <div
        role="region"
        aria-label={title}
        tabIndex={0}
        className="mt-2 max-h-[220px] overflow-y-auto rounded-lg border border-border focus-visible:outline-2 focus-visible:outline-primary"
      >
        <ul className="divide-y divide-border text-14 text-ink">
          {shown.map((item, i) => (
            <li key={i} className="px-3.5 py-2.5 break-words">
              {item}
            </li>
          ))}
        </ul>
        {items.length > shown.length ? (
          <button
            type="button"
            onClick={() => setAll(true)}
            className="min-h-11 w-full border-t border-border text-14 font-semibold text-primary hover:underline"
          >
            {t.showAll(items.length)}
          </button>
        ) : null}
      </div>
    </section>
  );
}
