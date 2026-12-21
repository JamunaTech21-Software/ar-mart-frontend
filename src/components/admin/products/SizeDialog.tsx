"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { Button, Checkbox, Modal, MoneyInput, TextInput } from "@/components/ui";
import { en } from "@/i18n/en";
import { SIZE_FIELDS, sizeErrorKey, sizeErrors, typedNumber, type FormSize, type SizeField } from "./product-values";

const t = en.admin.products.form.sizes;
const { pricing } = en.admin.products.form;

export const sizeFieldNames: Record<SizeField, string> = {
  labelBn: t.labelBn,
  labelEn: t.labelEn,
  weightGrams: t.weight,
  sku: t.columns.sku,
  price: pricing.price,
  compareAtPrice: pricing.compareAt,
  costPrice: pricing.cost,
  stock: t.columns.stock,
  lowStockThreshold: t.lowLimit,
};
const TEXT: readonly SizeField[] = ["labelBn", "labelEn", "sku"];
const NEEDED: readonly SizeField[] = [...TEXT, "price", "stock", "lowStockThreshold"];
const MONEY: readonly SizeField[] = ["price", "compareAtPrice", "costPrice"];

type SizeDialogProps = {
  size: FormSize;
  isNew: boolean;
  /** Of the whole form, from the last time it was saved. */
  errors: Record<string, string>;
  onClose: () => void;
  onApply: (size: FormSize) => void;
  onRemove: () => void;
};

/**
 * One size with everything the table has no place for: names, compare-at price, cost and low-stock limit
 * (AM-103; not in the PDF). It only changes the form; the product is saved with "Save".
 */
export function SizeDialog({ size, isNew, errors: formErrors, onClose, onApply, onRemove }: SizeDialogProps) {
  const [draft, setDraft] = useState(size);
  const [removing, setRemoving] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<SizeField, string>>>(() =>
    Object.fromEntries(SIZE_FIELDS.map((field) => [field, formErrors[sizeErrorKey(size.key, field)]])),
  );
  const fieldsRef = useRef<HTMLDivElement>(null);
  const label = size.labelEn || size.labelBn;

  function apply() {
    const found = sizeErrors(draft);
    setErrors(found);
    if (Object.keys(found).length === 0) return onApply(draft);
    requestAnimationFrame(() => fieldsRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  }

  return (
    <Modal title={removing ? t.removeTitle(label) : isNew ? t.addTitle : t.editTitle(label)} onClose={onClose}>
      {removing ? (
        <>
          <p className="text-15 text-ink">{t.removeText}</p>
          <div className="mt-5 flex flex-wrap justify-end gap-2.5">
            <Button variant="text" autoFocus onClick={onClose}>
              {en.admin.products.cancel}
            </Button>
            <Button variant="danger" onClick={onRemove}>
              {t.remove}
            </Button>
          </div>
        </>
      ) : (
        <>
          <div
            ref={fieldsRef}
            className="grid items-start gap-x-4 gap-y-3 md:grid-cols-2"
            onKeyDown={(e: KeyboardEvent) => {
              if (e.key !== "Enter") return;
              // Not the product form around it.
              e.preventDefault();
              apply();
            }}
          >
            {SIZE_FIELDS.map((name) => {
              const Input = MONEY.includes(name) ? MoneyInput : TextInput;
              const text = TEXT.includes(name);
              const placeholder =
                name === "labelBn" ? t.labelBnPlaceholder : name === "labelEn" ? t.labelEnPlaceholder : undefined;
              return (
                <Input
                  key={name}
                  label={sizeFieldNames[name]}
                  required={NEEDED.includes(name)}
                  lang={name === "labelBn" ? "bn" : undefined}
                  placeholder={placeholder}
                  hint={name === "weightGrams" ? t.weightHint : undefined}
                  autoComplete="off"
                  spellCheck={false}
                  inputMode={text ? undefined : MONEY.includes(name) ? "decimal" : "numeric"}
                  maxLength={name === "sku" ? 64 : text ? 60 : 10}
                  value={draft[name]}
                  onChange={(e) => setDraft({ ...draft, [name]: text ? e.target.value : typedNumber(e.target.value) })}
                  error={errors[name]}
                />
              );
            })}
          </div>
          <div className="mt-4">
            {size.isDefault ? (
              <p className="text-14 text-muted">{t.isDefault}</p>
            ) : (
              <Checkbox
                checked={draft.isDefault}
                onChange={(e) => setDraft({ ...draft, isDefault: e.target.checked })}
                label={t.makeDefault}
              />
            )}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
            {isNew ? null : (
              <button
                type="button"
                // A size that was never saved is in no cart: nothing to ask.
                onClick={() => (size.id === null ? onRemove() : setRemoving(true))}
                className="relative mr-auto text-15 font-semibold text-red before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {t.remove}
              </button>
            )}
            <Button onClick={apply}>{isNew ? t.add : t.apply}</Button>
          </div>
        </>
      )}
    </Modal>
  );
}
