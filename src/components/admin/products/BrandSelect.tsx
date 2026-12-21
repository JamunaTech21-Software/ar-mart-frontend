"use client";

import { useState } from "react";
import { Button, Modal, Select, TextInput } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api } from "@/lib/api";
import type { AdminBrand } from "@/lib/api/admin-types";
import { fieldErrors } from "@/lib/forms";

const t = en.admin.products.form.brand;
const NEW = "new";

type BrandSelectProps = {
  brands: AdminBrand[];
  value: number | null;
  onChange: (id: number | null) => void;
  onAdded: (brand: AdminBrand) => void;
  error?: string;
};

/** Brand (PDF 16). The last choice adds a brand: no other page can do that. */
export function BrandSelect({ brands, value, onChange, onAdded, error }: BrandSelectProps) {
  const [name, setName] = useState<string | null>(null);
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function save() {
    if (busy || name === null) return;
    if (!name.trim()) return setProblem(t.needed);
    setBusy(true);
    setProblem(undefined);
    try {
      const { data } = await api.post<AdminBrand>("/admin/brands", { name: name.trim() });
      onAdded(data);
      onChange(data.id);
      setName(null);
    } catch (err) {
      setProblem(fieldErrors(err).name ?? adminErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Select
        label={t.label}
        value={value ?? ""}
        onChange={(e) => {
          if (e.target.value === NEW) {
            setProblem(undefined);
            setName("");
          } else onChange(e.target.value ? Number(e.target.value) : null);
        }}
        error={error}
      >
        <option value="">{t.none}</option>
        {brands.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
        <option value={NEW}>{t.add}</option>
      </Select>
      {name !== null ? (
        <Modal title={t.title} onClose={() => setName(null)} busy={busy}>
          <TextInput
            label={t.name}
            autoComplete="off"
            maxLength={120}
            value={name}
            error={problem}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              // Not the product form around it.
              e.preventDefault();
              void save();
            }}
          />
          <div className="mt-5 flex justify-end">
            <Button onClick={() => void save()}>{busy ? en.admin.products.form.saving : t.save}</Button>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
