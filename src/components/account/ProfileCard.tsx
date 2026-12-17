"use client";

import { useState } from "react";
import { LogIn } from "lucide-react";
import { Alert } from "@/components/ui";
import { en } from "@/i18n/en";
import { userMessage } from "@/lib/api";
import { signOut, useSession } from "@/lib/session";

const t = en.account;

/** Customer and account menu (PDF 09). Only Logout for now; the other menu items come with AM-49. */
export function ProfileCard() {
  const { customer } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!customer) return null;

  async function logout() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      // Stays busy: the home page is opening.
      await signOut();
    } catch (err) {
      setError(userMessage(err));
      setBusy(false);
    }
  }

  return (
    <section aria-label={t.title} className="rounded-card border border-border bg-white p-[18px] lg:w-[260px]">
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-pill bg-green-100 text-16 font-bold text-green-800"
        >
          {initials(customer.name)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-16 font-bold text-ink">{customer.name}</p>
          <p className="truncate text-14 text-muted">
            {customer.phone ? `${en.common.phonePrefix} ${customer.phone}` : customer.email}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={logout}
        aria-busy={busy}
        className="mt-2.5 flex h-11 w-full items-center gap-2.5 rounded-md px-3.5 text-15 text-ink hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <LogIn size={18} strokeWidth={2} aria-hidden="true" className="shrink-0" />
        {t.logout}
      </button>
      {error ? (
        <Alert tone="error" className="mt-2.5">
          {error}
        </Alert>
      ) : null}
    </section>
  );
}

/** "Rahima Akter" → "RA"; also right for names in Bangla, whose letters can be several characters. */
function initials(name: string): string {
  const letters = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  const first = (word: string) => letters.segment(word)[Symbol.iterator]().next().value?.segment ?? "";
  return name.trim().split(/\s+/).slice(0, 2).map(first).join("").toUpperCase();
}
