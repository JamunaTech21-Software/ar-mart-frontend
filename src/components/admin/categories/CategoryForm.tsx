"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert, Button, Select, TextInput, Toggle } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api } from "@/lib/api";
import type { AdminCategory } from "@/lib/api/admin-types";
import { fieldErrors, focusFirstError } from "@/lib/forms";
import { AdminCard } from "../AdminCard";
import { PictureField, type Picture } from "./PictureField";

const t = en.admin.categories;
const MAX_NAME = 120;

type Errors = { nameBn?: string; nameEn?: string; parentId?: string; picture?: string; form?: string };

type CategoryFormProps = {
  /** null: a new category. */
  category: AdminCategory | null;
  /** Top-level categories: only they can be a parent. */
  parents: AdminCategory[];
  onSaved: (category: AdminCategory) => void;
  onCancel: () => void;
};

const pictureOf = (c: AdminCategory | null): Picture | null => {
  if (c?.imagePath && c.imageUrl) return { kind: "image", path: c.imagePath, url: c.imageUrl };
  return c?.icon ? { kind: "icon", icon: c.icon } : null;
};

/** "Add category" (PDF 17); the same form changes one. Give it a new key for another category. */
export function CategoryForm({ category, parents, onSaved, onCancel }: CategoryFormProps) {
  const [nameBn, setNameBn] = useState(category?.nameBn ?? "");
  const [nameEn, setNameEn] = useState(category?.nameEn ?? "");
  const [parentId, setParentId] = useState(category?.parentId ?? null);
  const [picture, setPicture] = useState(() => pictureOf(category));
  const [showInMenu, setShowInMenu] = useState(category?.showInMenu ?? true);
  const [errors, setErrors] = useState<Errors>({});
  const [added, setAdded] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const hasChildren = Boolean(category?.children.length);

  // Below 1280px the form is above the list: bring it into view when somebody edits.
  useEffect(() => {
    if (!category) return;
    const form = formRef.current;
    form?.parentElement?.scrollIntoView({ block: "nearest" });
    form?.querySelector("input")?.focus({ preventScroll: true });
  }, [category]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || uploading) return;
    const form = e.currentTarget;
    const names = { nameBn: nameBn.trim(), nameEn: nameEn.trim() };
    const found: Errors = {
      nameBn: names.nameBn ? undefined : t.errors.nameBn,
      nameEn: names.nameEn ? undefined : t.errors.nameEn,
    };
    setErrors(found);
    setAdded(null);
    if (found.nameBn || found.nameEn) return focusFirstError(form);

    const body = {
      ...names,
      parentId,
      imagePath: picture?.kind === "image" ? picture.path : null,
      icon: picture?.kind === "icon" ? picture.icon : null,
      showInMenu,
    };
    setBusy(true);
    try {
      const { data } = category
        ? await api.patch<AdminCategory>(`/admin/categories/${category.id}`, body)
        : await api.post<AdminCategory>("/admin/categories", body);
      if (!category) {
        setNameBn("");
        setNameEn("");
        setParentId(null);
        setPicture(null);
        setShowInMenu(true);
        setAdded(data.nameEn);
      }
      onSaved(data);
    } catch (err) {
      const f = fieldErrors(err);
      const wrong: Errors = {
        nameBn: f.nameBn,
        // The address of a category is made from its English name.
        nameEn: f.nameEn ?? (f.slug ? t.errors.englishLetters : undefined),
        parentId: f.parentId,
        picture: f.imagePath ?? f.icon,
      };
      setErrors(Object.values(wrong).some(Boolean) ? wrong : { form: adminErrorMessage(err) });
      focusFirstError(form);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminCard title={category ? t.editTitle : t.addTitle} className="scroll-mt-20">
      <form ref={formRef} onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-2.5 p-4 md:p-5">
        <TextInput
          label={t.nameBn}
          lang="bn"
          autoComplete="off"
          maxLength={MAX_NAME}
          placeholder={t.nameBnPlaceholder}
          value={nameBn}
          onChange={(e) => setNameBn(e.target.value)}
          error={errors.nameBn}
        />
        <TextInput
          label={t.nameEn}
          autoComplete="off"
          maxLength={MAX_NAME}
          placeholder={t.nameEnPlaceholder}
          value={nameEn}
          onChange={(e) => setNameEn(e.target.value)}
          error={errors.nameEn}
        />
        <Select
          label={t.parent}
          value={parentId ?? ""}
          disabled={hasChildren}
          onChange={(e) => setParentId(e.target.value ? Number(e.target.value) : null)}
          hint={hasChildren ? t.parentFixed : undefined}
          error={errors.parentId}
        >
          <option value="">{t.noParent}</option>
          {parents
            .filter((p) => p.id !== category?.id)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.nameEn}
              </option>
            ))}
        </Select>
        <PictureField value={picture} onChange={setPicture} onBusyChange={setUploading} error={errors.picture} />
        <Toggle
          checked={showInMenu}
          onCheckedChange={setShowInMenu}
          label={<span className="text-15">{t.showInMenu}</span>}
          className="my-1 w-full flex-row-reverse justify-between"
        />
        {errors.form ? <Alert tone="error">{errors.form}</Alert> : null}
        {added ? <Alert tone="success">{t.added(added)}</Alert> : null}
        <Button type="submit" fullWidth aria-disabled={uploading}>
          {busy ? t.saving : category ? t.save : t.addTitle}
        </Button>
        {category ? (
          <Button variant="text" fullWidth onClick={busy ? undefined : onCancel}>
            {t.cancel}
          </Button>
        ) : null}
      </form>
    </AdminCard>
  );
}
