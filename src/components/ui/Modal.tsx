"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { en } from "@/i18n/en";
import { cn } from "@/lib/cn";
import { IconButton } from "./IconButton";

type ModalProps = {
  title: string;
  onClose: () => void;
  /** While something is being saved, the dialog cannot be closed. */
  busy?: boolean;
  /** For lists; the usual dialog is 480px. */
  wide?: boolean;
  children: ReactNode;
};

/**
 * Dialog in the middle of the page. Not in the PDF: card, header and backdrop follow the cart panel (PDF 31).
 * A native modal dialog, so the focus stays inside. Escape closes it; a click beside it does not, so nothing
 * that was typed gets lost. Render it only while it is open.
 */
export function Modal({ title, onClose, busy = false, wide = false, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  const titleId = useId();

  useEffect(() => {
    opener.current ??= document.activeElement;
    ref.current?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      // The browser gives the focus back only if the dialog was closed before it left the page.
      if (opener.current instanceof HTMLElement) opener.current.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(e) => {
        if (busy) e.preventDefault();
      }}
      className={cn(
        "m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] overflow-y-auto rounded-card bg-white text-ink shadow-toast backdrop:bg-overlay",
        wide ? "max-w-[680px]" : "max-w-[480px]",
      )}
    >
      <div className="flex min-h-16 items-center justify-between gap-3 border-b border-border px-5 py-3">
        <h2 id={titleId} className="min-w-0 font-sans text-18 font-bold break-words">
          {title}
        </h2>
        <IconButton
          label={en.common.close}
          icon={<X size={18} strokeWidth={2} aria-hidden="true" />}
          disabled={busy}
          onClick={() => ref.current?.close()}
        />
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}
