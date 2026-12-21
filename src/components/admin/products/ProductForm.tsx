"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { Alert, Button, Checkbox, SegmentedControl, Select, Textarea, TextInput, Toggle } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api, isApiError } from "@/lib/api";
import type { AdminBrand, AdminCategory, AdminProduct, ProductMissing } from "@/lib/api/admin-types";
import { fieldErrors, focusFirstError } from "@/lib/forms";
import { showInShop } from "@/lib/show-in-shop";
import { AdminCard } from "../AdminCard";
import { useLeaveGuard } from "../LeaveGuard";
import { BrandSelect } from "./BrandSelect";
import { ProductImages } from "./ProductImages";
import { requestBody, slugify, valuesOf, type ProductValues } from "./product-values";
import { RichTextEditor } from "./RichTextEditor";
import { TagInput } from "./TagInput";

const t = en.admin.products.form;
const LANGUAGES = [
  { id: "Bn", label: t.bangla },
  { id: "En", label: t.english },
] as const;
type Language = (typeof LANGUAGES)[number]["id"];
const BADGES = ["newArrival", "bestSeller", "hotDeal", "pureNatural"] as const;
const FIELDS = ["nameBn", "nameEn", "slug", "categoryId", "brandId", "tags"];
const TEXTS = ["description", "shortDescription", "usage"] as const;

type Notice =
  | { kind: "saved" | "error"; text: string }
  | { kind: "incomplete"; missing: ProductMissing[] }
  | { kind: "conflict"; text: string };

type ProductFormProps = {
  /** null: a new product. */
  product: AdminProduct | null;
  categories: AdminCategory[];
  brands: AdminBrand[];
  onBrandAdded: (brand: AdminBrand) => void;
  onSaved: (product: AdminProduct) => void;
  /** Somebody else saved this product: load it again. */
  onReload: () => void;
};

/** API messages for a field start in lower case ("is already used by another product"). */
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Add / edit product, part 1: texts, images, status, organize and badges (PDF 16, AM-102). */
export function ProductForm({ product, categories, brands, onBrandAdded, onSaved, onReload }: ProductFormProps) {
  const saved = useMemo(() => valuesOf(product), [product]);
  const [values, setValues] = useState(saved);
  /** The address follows the English name until somebody types one; only for a new product. */
  const [ownSlug, setOwnSlug] = useState(false);
  const [language, setLanguage] = useState<Language>("Bn");
  /** The editors read their text once; a new number shows the cleaned text of the answer. */
  const [version, setVersion] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);

  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(saved), [values, saved]);
  const { question, release } = useLeaveGuard(dirty);
  const waiting = Object.values(uploading).some(Boolean);
  const suggestSlug = !product && !ownSlug;
  const slug = suggestSlug ? slugify(values.nameEn) : values.slug;
  const slugChanged = product?.status === "PUBLISHED" && slug !== product.slug;

  // The save buttons are far from the message on a phone.
  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice]);

  const set = <K extends keyof ProductValues>(key: K, value: ProductValues[K]) =>
    setValues((now) => ({ ...now, [key]: value }));
  const setBusy = (part: string) => (busy: boolean) => setUploading((now) => ({ ...now, [part]: busy }));

  async function save(status = values.status) {
    if (saving) return;
    setNotice(null);
    if (waiting) return setNotice({ kind: "error", text: t.waitForImages });
    const found: Record<string, string> = {};
    if (!values.nameBn.trim()) found.nameBn = t.errors.nameBn;
    if (values.categoryId === null) found.categoryId = t.errors.category;
    setErrors(found);
    if (Object.keys(found).length > 0) return showErrors();

    setSaving(true);
    try {
      const body = requestBody({ ...values, status }, suggestSlug ? null : slug, product);
      const { data } = product
        ? await api.put<AdminProduct>(`/admin/products/${product.id}`, body)
        : await api.post<AdminProduct>("/admin/products", body);
      // Before the address changes, or the extra step of the guard would keep the old one.
      await release();
      setValues(valuesOf(data));
      setVersion((n) => n + 1);
      setNotice({ kind: "saved", text: product ? t.saved : t.added });
      onSaved(data);
      showInShop();
    } catch (err) {
      showFailure(err);
    } finally {
      setSaving(false);
    }
  }

  function showErrors() {
    if (formRef.current) focusFirstError(formRef.current);
  }

  function showFailure(err: unknown) {
    const missing = isApiError(err) ? (err.details as { missing?: ProductMissing[] } | undefined)?.missing : undefined;
    if (missing) return setNotice({ kind: "incomplete", missing });
    if (isApiError(err) && err.code === "CONFLICT") return setNotice({ kind: "conflict", text: err.message });

    const wrong: Record<string, string> = {};
    const others: string[] = [];
    for (const [path, message] of Object.entries(fieldErrors(err))) {
      const image = /^images\.(\d+)/.exec(path);
      const text = TEXTS.some((name) => path === `${name}Bn` || path === `${name}En`);
      if (image) wrong.images ??= `${t.images.number(Number(image[1]) + 1)}: ${message}`;
      else if (path === "images") wrong.images = sentence(message);
      else if (text || FIELDS.includes(path)) wrong[path] = sentence(message);
      else if (path.startsWith("tags.")) wrong.tags ??= sentence(message);
      else others.push(`${path}: ${message}`);
    }
    setErrors(wrong);
    if (Object.keys(wrong).length === 0) {
      setNotice({ kind: "error", text: others.length > 0 ? others.join(". ") : adminErrorMessage(err) });
      return;
    }
    if (others.length > 0) setNotice({ kind: "error", text: others.join(". ") });
    // A wrong text can be in the language that is not on the screen.
    const texts = TEXTS.flatMap((name) => LANGUAGES.filter((l) => wrong[name + l.id]).map((l) => l.id));
    if (texts.length > 0 && !texts.includes(language)) setLanguage(texts[0]);
    showErrors();
  }

  async function reload() {
    await release();
    onReload();
  }

  const lang = language === "Bn" ? "bn" : "en";
  const text = (name: (typeof TEXTS)[number]) => `${name}${language}` as const;
  const title = product ? [product.nameBn, product.nameEn].filter(Boolean).join(" · ") : t.addTitle;
  const languageName = language === "Bn" ? t.bangla : t.english;

  return (
    <form
      ref={formRef}
      noValidate
      aria-busy={saving}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <nav aria-label={en.common.breadcrumb} className="text-13 text-muted">
            <Link href={routes.adminProducts} className="hover:text-primary">
              {en.admin.products.title}
            </Link>
            <span aria-hidden="true"> › </span>
            <span aria-current="page">{product ? t.edit : t.add}</span>
          </nav>
          <h1 className="font-sans text-24 font-bold break-words text-ink">{title}</h1>
        </div>
        <div className="flex items-center gap-2">
          {/* Works with AM-103, like Preview. */}
          {product ? (
            <button
              type="button"
              disabled
              title={en.admin.comingSoon.title}
              className="inline-flex h-[34px] items-center gap-2 px-3.5 text-14 font-semibold text-red disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
              {t.delete}
            </button>
          ) : null}
          <Button type="submit" size="sm">
            {saving ? t.saving : t.save}
          </Button>
        </div>
      </div>

      {notice ? (
        <div ref={noticeRef} tabIndex={-1} className="mb-5 scroll-mt-20 outline-none">
          <Alert tone={notice.kind === "saved" ? "success" : notice.kind === "incomplete" ? "warning" : "error"}>
            {notice.kind === "incomplete"
              ? t.incomplete(notice.missing.map((m) => en.admin.products.missing[m]).join(", "))
              : notice.text}
          </Alert>
          {notice.kind === "incomplete" ? (
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => {
                set("status", "DRAFT");
                void save("DRAFT");
              }}
            >
              {t.saveDraft}
            </Button>
          ) : null}
          {notice.kind === "conflict" && product ? (
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void reload()}>
              {t.reload}
            </Button>
          ) : null}
        </div>
      ) : null}

      <div inert={saving} className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 gap-5">
          <AdminCard title={t.general}>
            <div className="flex flex-col gap-3 p-4 md:p-5">
              <div className="grid gap-x-4 gap-y-3 md:grid-cols-2">
                <TextInput
                  label={t.nameBn}
                  required
                  lang="bn"
                  autoComplete="off"
                  maxLength={200}
                  value={values.nameBn}
                  onChange={(e) => set("nameBn", e.target.value)}
                  error={errors.nameBn}
                />
                <TextInput
                  label={t.nameEn}
                  autoComplete="off"
                  maxLength={200}
                  value={values.nameEn}
                  onChange={(e) => set("nameEn", e.target.value)}
                  error={errors.nameEn}
                />
              </div>
              <div>
                <TextInput
                  label={t.slug}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={200}
                  value={slug}
                  onChange={(e) => {
                    setOwnSlug(e.target.value !== "");
                    set("slug", e.target.value);
                  }}
                  onBlur={() => {
                    if (!suggestSlug && slug) set("slug", slugify(slug));
                  }}
                  error={errors.slug}
                />
                {slugChanged ? (
                  <div role="status" className="mt-1.5 text-13 text-warning-text">
                    {t.slugWarning}{" "}
                    <button
                      type="button"
                      onClick={() => set("slug", product.slug)}
                      className="relative font-semibold underline before:absolute before:-inset-x-1 before:-inset-y-3"
                    >
                      {t.keepSlug}
                    </button>
                  </div>
                ) : null}
              </div>
              <RichTextEditor
                key={`description-${language}-${version}`}
                label={t.description}
                labelEnd={
                  <SegmentedControl
                    compact
                    label={t.language}
                    segments={LANGUAGES}
                    value={language}
                    onValueChange={(id) => setLanguage(id as Language)}
                  />
                }
                lang={lang}
                initialHtml={values[text("description")]}
                onChange={(html) => set(text("description"), html)}
                onBusyChange={setBusy("description")}
                error={errors[text("description")]}
              />
              <Textarea
                label={t.shortText(languageName)}
                lang={lang}
                rows={2}
                maxLength={500}
                value={values[text("shortDescription")] ?? ""}
                onChange={(e) => set(text("shortDescription"), e.target.value || null)}
                error={errors[text("shortDescription")]}
              />
              <RichTextEditor
                key={`usage-${language}-${version}`}
                label={t.usage(languageName)}
                lang={lang}
                initialHtml={values[text("usage")]}
                onChange={(html) => set(text("usage"), html)}
                onBusyChange={setBusy("usage")}
                error={errors[text("usage")]}
              />
            </div>
          </AdminCard>

          <ProductImages
            images={values.images}
            onChange={(change) => setValues((now) => ({ ...now, images: change(now.images) }))}
            onBusyChange={setBusy("images")}
            error={errors.images}
          />
        </div>

        <div className="grid min-w-0 gap-5">
          <AdminCard title={t.status}>
            <div className="flex flex-col gap-2.5 p-4 md:p-5">
              <Select
                aria-label={t.status}
                value={values.status}
                onChange={(e) => set("status", e.target.value as ProductValues["status"])}
              >
                <option value="PUBLISHED">{en.admin.products.statuses.PUBLISHED}</option>
                <option value="DRAFT">{en.admin.products.statuses.DRAFT}</option>
              </Select>
              <Toggle
                checked={values.showOnHomepage}
                onCheckedChange={(on) => set("showOnHomepage", on)}
                label={<span className="text-14">{t.showOnHomepage}</span>}
                className="relative w-full flex-row-reverse justify-between before:absolute before:-inset-y-1.5 before:inset-x-0"
              />
              <Toggle
                checked={values.allowPreorder}
                onCheckedChange={(on) => set("allowPreorder", on)}
                label={<span className="text-14">{t.allowPreorder}</span>}
                className="relative w-full flex-row-reverse justify-between before:absolute before:-inset-y-1.5 before:inset-x-0"
              />
            </div>
          </AdminCard>

          <AdminCard title={t.organize}>
            <div className="flex flex-col gap-2 p-4 md:p-5">
              <Select
                label={t.category}
                value={values.categoryId ?? ""}
                onChange={(e) => set("categoryId", e.target.value ? Number(e.target.value) : null)}
                error={errors.categoryId}
              >
                {values.categoryId === null ? <option value="">{t.chooseCategory}</option> : null}
                {categories.flatMap((c) => [
                  <option key={c.id} value={c.id}>
                    {c.nameEn}
                  </option>,
                  ...c.children.map((child) => (
                    <option key={child.id} value={child.id}>
                      {`${c.nameEn} › ${child.nameEn}`}
                    </option>
                  )),
                ])}
              </Select>
              <BrandSelect
                brands={brands}
                value={values.brandId}
                onChange={(id) => set("brandId", id)}
                onAdded={onBrandAdded}
                error={errors.brandId}
              />
              <TagInput value={values.tags} onChange={(tags) => set("tags", tags)} error={errors.tags} />
            </div>
          </AdminCard>

          <AdminCard title={t.badges}>
            <div className="flex flex-col gap-2.5 p-4 md:p-5">
              {BADGES.map((badge) => (
                <Checkbox
                  key={badge}
                  checked={values.badges[badge]}
                  onChange={(e) => set("badges", { ...values.badges, [badge]: e.target.checked })}
                  label={t.badgeNames[badge]}
                  className="relative self-start pl-0.5 before:absolute before:-inset-x-1 before:-inset-y-1.5"
                />
              ))}
            </div>
          </AdminCard>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled
              title={en.admin.comingSoon.title}
              className="h-control rounded-lg border border-border bg-sand text-16 font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t.preview}
            </button>
            <Button type="submit">{saving ? t.saving : t.saveProduct}</Button>
          </div>
        </div>
      </div>
      {question}
    </form>
  );
}
