"use client";

import { useState, type FormEvent } from "react";
import { Tag } from "lucide-react";
import { Alert, Button } from "@/components/ui";
import { en } from "@/i18n/en";
import { userMessage } from "@/lib/api";
import { applyCoupon, removeCoupon, useCart } from "@/lib/cart";
import { showSuccess } from "@/lib/notice";

const t = en.cart;

/** Coupon code with its answer underneath (PDF 04, 05, 32). */
export function CouponBox() {
  const { cart, couponRemoved } = useCart();
  const [typed, setTyped] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const coupon = cart?.coupon ?? null;
  const code = typed ?? coupon?.code ?? "";

  async function run(change: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await change();
      setTyped(null);
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!code.trim()) return setError(t.enterCoupon);
    void run(() => applyCoupon(code.trim()));
  }

  return (
    <div>
      <form onSubmit={submit} noValidate aria-busy={busy} className="flex gap-2">
        <input
          type="text"
          aria-label={t.couponCode}
          aria-invalid={error ? true : undefined}
          placeholder={t.couponCode}
          maxLength={40}
          autoComplete="off"
          autoCapitalize="characters"
          value={code}
          onChange={(e) => {
            setTyped(e.target.value);
            setError(null);
          }}
          className="h-[42px] min-w-0 flex-1 rounded-md border border-border-strong bg-white px-3.5 text-15 text-ink outline-none placeholder:text-subtle focus:border-primary aria-invalid:border-error"
        />
        <Button type="submit" variant="outline">
          {t.applyCoupon}
        </Button>
      </form>
      {error ? (
        <Alert tone="error" className="mt-2">
          {error}
        </Alert>
      ) : coupon ? (
        <Alert tone="success" icon={<Tag size={16} strokeWidth={2} aria-hidden="true" />} className="mt-2">
          <span className="flex items-center justify-between gap-3">
            {t.couponApplied(coupon.code, coupon.labelEn)}
            <button
              type="button"
              aria-label={t.removeCoupon(coupon.code)}
              onClick={() =>
                void run(async () => {
                  await removeCoupon();
                  showSuccess(en.notices.couponRemoved(coupon.code));
                })
              }
              className="relative shrink-0 rounded-xs text-14 font-semibold before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {t.removeShort}
            </button>
          </span>
        </Alert>
      ) : couponRemoved ? (
        <Alert tone="warning" className="mt-2">
          {t.couponRemoved(couponRemoved.code, couponRemoved.reason)}
        </Alert>
      ) : null}
    </div>
  );
}
