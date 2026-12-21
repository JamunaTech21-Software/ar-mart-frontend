"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { Alert, Button, Modal } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, isApiError } from "@/lib/api";
import type { ProductImportReport, ProductImportResult } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { downloadFile, todayInDhaka } from "@/lib/download";
import { ImportReport } from "./ImportReport";

const t = en.admin.products.transfer;
const PATH = "/admin/products/import";
const MAX_BYTES = 5 * 1024 * 1024;
/** A full file takes the API a few seconds. */
const TIMEOUT_MS = 90_000;

type Chosen = { name: string; data: Blob };
type Busy = "export" | "example" | "check" | "save";

type ImportExportProps = {
  /** Filters of the list, without the page. */
  filters: Record<string, string>;
  filtered: boolean;
  /** Products in the list; null while it is loading. */
  total: number | null;
  onClose: () => void;
  onSaved: (result: ProductImportResult) => void;
  /** No answer came while saving: the products may have changed. */
  onUnsure: () => void;
};

function errorText(err: unknown): string {
  // What is wrong with the file itself.
  const details = isApiError(err) && err.status === 400 ? err.details : undefined;
  const first = Array.isArray(details) ? (details[0] as { message?: unknown } | undefined) : undefined;
  return typeof first?.message === "string" ? first.message : adminErrorMessage(err);
}

function formOf({ name, data }: Chosen) {
  const form = new FormData();
  form.append("file", data, name);
  return form;
}

/** Import / Export of the products page (AM-105). The PDF shows only the button; the dialog is from the UI kit. */
export function ImportExport({ filters, filtered, total, onClose, onSaved, onUnsure }: ImportExportProps) {
  const input = useRef<HTMLInputElement>(null);
  const checking = useRef<AbortController | null>(null);
  /** `busy` changes only with the next render: too late for a quick double click. */
  const saving = useRef(false);
  const [busy, setBusy] = useState<Busy | null>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<{ file: Chosen; report: ProductImportReport; again: boolean } | null>(null);

  useEffect(() => () => checking.current?.abort(), []);

  async function download(kind: "export" | "example") {
    if (busy) return;
    setBusy(kind);
    setError(null);
    try {
      if (kind === "export") await downloadFile("/admin/products/export", `ar-mart-products-${todayInDhaka()}.csv`, filters);
      else await downloadFile(`${PATH}/example`, "ar-mart-products-example.csv");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  }

  /** Reads the file and reports; the API saves nothing. */
  async function check(file: Chosen, again: boolean) {
    const mine = new AbortController();
    checking.current = mine;
    setBusy("check");
    setError(null);
    try {
      const { data } = await api.post<ProductImportReport>(PATH, formOf(file), {
        query: { check: true },
        signal: mine.signal,
        timeoutMs: TIMEOUT_MS,
      });
      if (!mine.signal.aborted) setChecked({ file, report: data, again });
    } catch (err) {
      if (mine.signal.aborted) return;
      setChecked(null);
      setError(errorText(err));
    } finally {
      if (!mine.signal.aborted) setBusy(null);
    }
  }

  async function choose(file: File | undefined) {
    if (!file || busy) return;
    setChecked(null);
    if (file.size > MAX_BYTES) return setError(t.tooLarge);
    try {
      // Kept in memory: exactly what was checked is saved, even if the file is changed in Excel meanwhile.
      const data = new Blob([await file.arrayBuffer()], { type: "text/csv" });
      await check({ name: file.name, data }, false);
    } catch {
      setError(t.notReadable);
    }
  }

  async function save() {
    if (busy || saving.current || !checked?.report.token) return;
    saving.current = true;
    setBusy("save");
    setError(null);
    try {
      const { data } = await api.post<ProductImportResult>(PATH, formOf(checked.file), {
        query: { token: checked.report.token },
        timeoutMs: TIMEOUT_MS,
      });
      onSaved(data);
    } catch (err) {
      if (isApiError(err) && err.status === 409) return await check(checked.file, true);
      if (isApiError(err) && (err.status === 0 || err.status >= 500)) onUnsure();
      setError(errorText(err));
      setBusy(null);
    } finally {
      saving.current = false;
    }
  }

  const picker = (
    <input
      ref={input}
      type="file"
      accept=".csv,text/csv"
      hidden
      onChange={(e) => {
        const file = e.target.files?.[0];
        // The same file can be chosen again after it was corrected.
        e.target.value = "";
        void choose(file);
      }}
    />
  );
  const problem = error ? (
    <Alert tone="error" className="mb-4">
      {error}
    </Alert>
  ) : null;

  if (checked) {
    const { file, report, again } = checked;
    return (
      <Modal wide title={t.checkTitle} onClose={onClose} busy={busy === "save"}>
        {picker}
        {again ? (
          <Alert tone="warning" className="mb-4">
            {t.again}
          </Alert>
        ) : null}
        {problem}
        <ImportReport fileName={file.name} report={report} />
        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <Button variant={report.token ? "text" : "outline"} aria-disabled={busy !== null} onClick={() => input.current?.click()}>
            {t.chooseOther}
          </Button>
          {report.token ? (
            <Button aria-disabled={busy !== null} onClick={() => void save()}>
              {busy === "save" ? t.saving : busy === "check" ? t.checking : t.confirm}
            </Button>
          ) : null}
        </div>
      </Modal>
    );
  }

  return (
    <Modal wide title={t.title} onClose={onClose}>
      {picker}
      {problem}
      <section>
        <h3 className="font-sans text-16 font-bold text-ink">{t.exportTitle}</h3>
        <p className="mt-1 text-14 text-muted">{t.exportText(total, filtered)}</p>
        <Button
          variant="outline"
          className="mt-3"
          aria-disabled={busy !== null}
          iconStart={<Download size={18} strokeWidth={2} aria-hidden="true" />}
          onClick={() => void download("export")}
        >
          {busy === "export" ? t.preparing : t.exportButton}
        </Button>
      </section>

      <section className="mt-5 border-t border-border pt-5">
        <h3 className="font-sans text-16 font-bold text-ink">{t.importTitle}</h3>
        <p className="mt-1 text-14 text-muted">{t.importText}</p>
        <div
          aria-busy={busy === "check"}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void choose(e.dataTransfer.files[0]);
          }}
          className={cn(
            "mt-3 flex min-h-[137px] flex-col items-center justify-center rounded-lg border-2 border-dashed bg-cream p-4 text-center text-14 text-muted",
            over ? "border-primary" : "border-line",
          )}
        >
          <FileSpreadsheet size={24} strokeWidth={1.75} aria-hidden="true" className="mb-3" />
          {busy === "check" ? (
            <p role="status">{t.checking}</p>
          ) : (
            <p>
              <span className="font-semibold text-ink">{t.drop}</span> {en.auth.or}{" "}
              <button
                type="button"
                onClick={() => input.current?.click()}
                className="relative font-semibold text-primary before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline"
              >
                {t.choose}
              </button>
            </p>
          )}
        </div>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-14 text-muted">
          {t.hints.map((hint) => (
            <li key={hint}>{hint}</li>
          ))}
        </ul>
        <button
          type="button"
          aria-disabled={busy !== null}
          onClick={() => void download("example")}
          className="relative mt-3 text-14 font-semibold text-primary before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline"
        >
          {busy === "example" ? t.preparing : t.example}
        </button>
      </section>
    </Modal>
  );
}
