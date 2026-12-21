"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Download, EyeOff, Plus } from "lucide-react";
import { Alert, Button, ButtonLink, Modal, Pagination, Select, type AlertTone } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, ClientErrorCode, isApiError } from "@/lib/api";
import type { AdminCategory, AdminProductRow, AdminProductsMeta, BulkProductsResult, ProductMissing } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { showInShop } from "@/lib/show-in-shop";
import { changeQuery, pageHref } from "@/lib/url-query";
import { BulkBar } from "../BulkBar";
import { ListSearch } from "../ListSearch";
import { ProductRows, productName } from "./ProductRows";

const t = en.admin.products;
const STOCK = ["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK"] as const;
const STATUS = ["PUBLISHED", "DRAFT"] as const;
type BulkAction = "publish" | "unpublish" | "delete";

type Notice = { tone: AlertTone; lines: string[] };
type Loaded = { key: string; rows: AdminProductRow[]; meta: AdminProductsMeta };
type Deleting = { ids: number[]; name: string | null };

const missingText = (missing: ProductMissing[]) => missing.map((m) => t.missing[m]).join(", ");
/** Somebody can type anything into the address. */
const known = (value: string | null, allowed: readonly string[]) => (value && allowed.includes(value) ? value : "");

/** Products page (PDF 15, AM-99). Search, filters and page are in the address. */
export function Products() {
  const pathname = usePathname();
  const params = useSearchParams();
  const q = params.get("q")?.trim().slice(0, 100) ?? "";
  const category = params.get("category") ?? "";
  const stock = known(params.get("stock"), STOCK);
  const status = known(params.get("status"), STATUS);
  const page = Math.max(1, Math.trunc(Number(params.get("page"))) || 1);
  const key = JSON.stringify({ q, category, stock, status, page });

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState<{ key: string; message: string } | null>(null);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  /** Ticked rows belong to one page of the list; another page or filter starts without any. */
  const [ticked, setTicked] = useState<{ key: string; ids: ReadonlySet<number> }>({ key, ids: new Set() });
  const [busyId, setBusyId] = useState<number | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [deleting, setDeleting] = useState<Deleting | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    request.current?.abort();
    const mine = new AbortController();
    request.current = mine;
    try {
      const { data, meta } = await api.get<AdminProductRow[], AdminProductsMeta>("/admin/products", {
        query: JSON.parse(key) as Record<string, string | number>,
        signal: mine.signal,
      });
      if (mine.signal.aborted || !meta) return;
      // The last product of the last page was deleted, or the address has a page that does not exist.
      if (data.length === 0 && meta.total > 0) return changeQuery({ page: meta.totalPages > 1 ? meta.totalPages : null }, { replace: true });
      setLoaded({ key, rows: data, meta });
      setFailed(null);
    } catch (err) {
      if (mine.signal.aborted || (isApiError(err) && err.code === ClientErrorCode.ABORTED)) return;
      setFailed({ key, message: adminErrorMessage(err) });
    }
  }, [key]);

  useEffect(() => {
    // The state changes only after the answer.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    return () => request.current?.abort();
  }, [load]);

  useEffect(() => {
    let gone = false;
    // Without the list the filter only offers "All categories"; the products matter more.
    api.get<AdminCategory[]>("/admin/categories").then(
      ({ data }) => {
        if (!gone) setCategories(data);
      },
      () => undefined,
    );
    return () => {
      gone = true;
    };
  }, []);

  // On phones the message can be far above the switch that was used.
  useEffect(() => {
    if (notice) noticeRef.current?.scrollIntoView({ block: "nearest" });
  }, [notice]);

  const rows = loaded?.rows ?? [];
  const meta = loaded?.meta;
  const error = failed?.key === key ? failed.message : null;
  const waiting = !error && loaded?.key !== key;
  const selected = ticked.key === key ? ticked.ids : new Set<number>();
  const filtered = Boolean(q || category || stock || status);

  const setFilter = (changes: Record<string, string>) => {
    setNotice(null);
    changeQuery({ ...changes, page: null });
  };

  function select(ids: number[], on: boolean) {
    const next = new Set(selected);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    setTicked({ key, ids: next });
  }

  async function setPublished(product: AdminProductRow, publish: boolean) {
    setBusyId(product.id);
    setNotice(null);
    try {
      const { data } = await api.patch<AdminProductRow>(`/admin/products/${product.id}/status`, {
        status: publish ? "PUBLISHED" : "DRAFT",
      });
      setLoaded((now) => now && { ...now, rows: now.rows.map((r) => (r.id === data.id ? data : r)) });
      showInShop();
      // The product may not belong into the filtered list any more.
      if (status) await load();
    } catch (err) {
      const missing = isApiError(err) ? (err.details as { missing?: ProductMissing[] } | undefined)?.missing : undefined;
      setNotice({
        tone: "error",
        lines: [missing ? t.incomplete(productName(product), missingText(missing)) : adminErrorMessage(err)],
      });
    } finally {
      setBusyId(null);
    }
  }

  async function runBulk(action: BulkAction, ids: number[]) {
    const { data } = await api.post<BulkProductsResult>("/admin/products/bulk", { ids, action });
    const lines = data.failed.map((f) =>
      f.reason === "INCOMPLETE" ? t.incomplete(f.nameEn || `#${f.id}`, missingText(f.missing)) : t.gone(f.nameEn || `#${f.id}`),
    );
    if (data.done.length > 0) {
      lines.unshift(t.bulkDone[action](data.done.length));
      showInShop();
    }
    setNotice({ tone: data.failed.length === 0 ? "success" : "warning", lines });
    // What failed stays ticked.
    setTicked({ key, ids: new Set(data.failed.filter((f) => f.reason === "INCOMPLETE").map((f) => f.id)) });
    await load();
  }

  async function bulk(action: "publish" | "unpublish") {
    if (bulkBusy) return;
    setBulkBusy(true);
    setNotice(null);
    try {
      await runBulk(action, [...selected]);
    } catch (err) {
      setNotice({ tone: "error", lines: [adminErrorMessage(err)] });
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-sans text-24 font-bold text-ink">{t.title}</h1>
          <p className="mt-0.5 min-h-[22px] text-14 text-muted">
            {meta ? t.summary(meta.summary.products, meta.summary.lowStock) : ""}
          </p>
        </div>
        <ButtonLink
          href={routes.adminProductNew}
          size="sm"
          iconStart={<Plus size={16} strokeWidth={2} aria-hidden="true" />}
        >
          {t.add}
        </ButtonLink>
      </div>

      <section aria-label={t.title} className="overflow-hidden rounded-card border border-border bg-white">
        <div className="grid grid-cols-2 items-center gap-2.5 px-4 py-3.5 md:grid-cols-[1fr_1fr_1fr_auto] xl:grid-cols-[minmax(0,1fr)_170px_150px_150px_auto]">
          <ListSearch
            label={t.search}
            value={q}
            onSearch={(next) => {
              setNotice(null);
              changeQuery({ q: next, page: null }, { replace: true });
            }}
            className="col-span-full xl:col-span-1"
          />
          <Select
            compact
            aria-label={t.columns.category}
            value={category}
            onChange={(e) => setFilter({ category: e.target.value })}
            className="max-md:col-span-full"
          >
            <option value="">{t.allCategories}</option>
            {categories.flatMap((c) => [
              <option key={c.id} value={c.slug}>
                {c.nameEn}
              </option>,
              ...c.children.map((child) => (
                <option key={child.id} value={child.slug}>
                  {`\u00a0\u00a0\u00a0${child.nameEn}`}
                </option>
              )),
            ])}
          </Select>
          <Select compact aria-label={t.columns.stock} value={stock} onChange={(e) => setFilter({ stock: e.target.value })}>
            <option value="">{t.anyStock}</option>
            {STOCK.map((s) => (
              <option key={s} value={s}>
                {t.stock[s]}
              </option>
            ))}
          </Select>
          <Select compact aria-label={t.status} value={status} onChange={(e) => setFilter({ status: e.target.value })}>
            <option value="">{t.anyStatus}</option>
            {STATUS.map((s) => (
              <option key={s} value={s}>
                {t.statuses[s]}
              </option>
            ))}
          </Select>
          {/* The dialog comes with AM-105. */}
          <Button
            variant="outline"
            size="sm"
            disabled
            title={en.admin.comingSoon.title}
            iconStart={<Download size={16} strokeWidth={2} aria-hidden="true" />}
            className="max-md:col-span-full max-md:justify-self-start"
          >
            {t.importExport}
          </Button>
        </div>

        {selected.size > 0 ? (
          <BulkBar count={selected.size}>
            <Button
              size="sm"
              iconStart={<Check size={16} strokeWidth={2.25} aria-hidden="true" />}
              onClick={() => void bulk("publish")}
            >
              {t.publish}
            </Button>
            <Button
              size="sm"
              variant="outline"
              iconStart={<EyeOff size={16} strokeWidth={2} aria-hidden="true" />}
              onClick={() => void bulk("unpublish")}
            >
              {t.unpublish}
            </Button>
            <button
              type="button"
              onClick={() => {
                const ids = [...selected];
                const one = ids.length === 1 ? rows.find((r) => r.id === ids[0]) : undefined;
                if (!bulkBusy) setDeleting({ ids, name: one ? productName(one) : null });
              }}
              className="relative px-3 text-14 font-semibold text-red before:absolute before:-inset-y-3 before:inset-x-0 hover:underline"
            >
              {t.deleteSelected}
            </button>
          </BulkBar>
        ) : null}

        {notice || error ? (
          <div ref={noticeRef} className="scroll-mt-20 border-t border-border p-4">
            {error ? (
              <>
                <Alert tone="error">{error}</Alert>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  <Button variant="outline" size="sm" onClick={() => void load()}>
                    {en.account.tryAgain}
                  </Button>
                  {filtered ? <ClearFilters /> : null}
                </div>
              </>
            ) : (
              <Alert tone={notice?.tone ?? "info"}>
                {notice?.lines.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </Alert>
            )}
          </div>
        ) : null}

        {error ? null : meta ? (
          <div aria-busy={waiting} className={cn("transition-opacity", waiting && "opacity-60")}>
            {rows.length > 0 ? (
              <ProductRows
                rows={rows}
                stockFilter={stock}
                search={q}
                selected={selected}
                busyId={busyId}
                onSelect={select}
                onPublish={(p, on) => void setPublished(p, on)}
                onDelete={(p) => setDeleting({ ids: [p.id], name: productName(p) })}
              />
            ) : (
              <div className="flex flex-col items-center gap-3 border-t border-border px-4 py-14">
                <p role="status" className="text-15 text-muted">
                  {filtered ? t.noMatch : t.empty}
                </p>
                {filtered ? <ClearFilters /> : null}
              </div>
            )}
            {rows.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <p role="status" className="text-13 text-muted">
                  {t.showing((meta.page - 1) * meta.limit + 1, (meta.page - 1) * meta.limit + rows.length, meta.total)}
                </p>
                <Pagination
                  compact
                  page={meta.page}
                  totalPages={meta.totalPages}
                  hrefFor={(n) => pageHref(pathname, params.toString(), n)}
                />
              </div>
            ) : null}
          </div>
        ) : (
          <p role="status" className="border-t border-border px-5 py-16 text-center text-15 text-muted">
            {en.home.loading}
          </p>
        )}
      </section>

      {deleting ? (
        <DeleteProducts
          deleting={deleting}
          onClose={() => setDeleting(null)}
          onConfirm={() => runBulk("delete", deleting.ids)}
        />
      ) : null}
    </>
  );
}

function ClearFilters() {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => changeQuery({ q: null, category: null, stock: null, status: null, page: null })}
    >
      {t.clearFilters}
    </Button>
  );
}

type DeleteProductsProps = { deleting: Deleting; onClose: () => void; onConfirm: () => Promise<void> };

function DeleteProducts({ deleting: { ids, name }, onClose, onConfirm }: DeleteProductsProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(adminErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={name ? t.remove.title(name) : t.remove.titleMany(ids.length)} onClose={onClose} busy={busy}>
      <p className="text-15 text-ink">{t.remove.text}</p>
      <p className="mt-2 text-14 text-muted">{t.remove.unpublish}</p>
      {error ? (
        <Alert tone="error" className="mt-4">
          {error}
        </Alert>
      ) : null}
      <div className="mt-5 flex flex-wrap justify-end gap-2.5">
        <Button variant="text" onClick={busy ? undefined : onClose}>
          {t.cancel}
        </Button>
        <Button variant="danger" onClick={() => void confirm()}>
          {busy ? t.remove.busy : t.remove.confirm}
        </Button>
      </div>
    </Modal>
  );
}
