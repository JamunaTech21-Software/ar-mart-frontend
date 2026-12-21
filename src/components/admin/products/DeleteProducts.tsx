"use client";

import { useState } from "react";
import { Alert, Button, Modal } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";

const t = en.admin.products;

type DeleteProductsProps = {
  count: number;
  /** Set for one product. */
  name: string | null;
  /** How to only hide it instead. */
  hint: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

/** Asks before products are deleted; stays open with the message when it fails. */
export function DeleteProducts({ count, name, hint, onClose, onConfirm }: DeleteProductsProps) {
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
    <Modal title={name ? t.remove.title(name) : t.remove.titleMany(count)} onClose={onClose} busy={busy}>
      <p className="text-15 text-ink">{t.remove.text}</p>
      <p className="mt-2 text-14 text-muted">{hint}</p>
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
