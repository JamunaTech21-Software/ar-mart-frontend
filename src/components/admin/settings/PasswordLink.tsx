"use client";

import { useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button, Modal, TextInput } from "@/components/ui";
import { en } from "@/i18n/en";
import type { StaffPasswordLink } from "@/lib/api/admin-types";
import { formatMoment } from "@/lib/format";

const t = en.admin.staff.link;

type PasswordLinkProps = { name: string; link: StaffPasswordLink; onClose: () => void };

/** The link with which a staff member chooses a password. The API sends it only once. */
export function PasswordLink({ name, link, onClose }: PasswordLinkProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
    } catch {
      // The browser does not allow it: mark the text, so it can be copied by hand.
      rootRef.current?.querySelector("input")?.select();
    }
  }

  return (
    <Modal title={t.title} onClose={onClose}>
      <div ref={rootRef}>
        <p className="text-15 break-words text-ink">{t.text(name)}</p>
        <p className="mt-1 text-14 text-muted">{t.once(formatMoment(link.expiresAt))}</p>
        <TextInput
          label={t.label}
          readOnly
          value={link.url}
          onFocus={(e) => e.currentTarget.select()}
          className="mt-4"
        />
        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <Button variant="text" onClick={onClose}>
            {t.done}
          </Button>
          <Button
            iconStart={
              copied ? (
                <Check size={16} strokeWidth={2.25} aria-hidden="true" />
              ) : (
                <Copy size={16} strokeWidth={2} aria-hidden="true" />
              )
            }
            onClick={() => void copy()}
          >
            <span aria-live="polite">{copied ? t.copied : t.copy}</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
