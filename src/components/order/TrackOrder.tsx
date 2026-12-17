"use client";

import { useSearchParams } from "next/navigation";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Search } from "lucide-react";
import { Alert, BannerCurves, Button, PhoneInput, TextInput } from "@/components/ui";
import { en } from "@/i18n/en";
import { isApiError, userMessage } from "@/lib/api";
import type { TrackedOrder } from "@/lib/api/order-types";
import { normalizePhone } from "@/lib/auth";
import { fieldErrors, focusFirstError } from "@/lib/forms";
import { trackOrder } from "@/lib/order";
import { ItemsCard, TimelineCard } from "./OrderCards";

const t = en.track;

type Errors = { orderNo?: string; phone?: string; form?: string };
type Props = { help: ReactNode };

/** The confirmation page hands over the order number in the address, never the phone number (AM-73). */
export function TrackOrderFromAddress({ help }: Props) {
  const orderNo = useSearchParams().get("order") ?? "";
  const given = /^AR-\d{1,10}$/.test(orderNo) ? `#${orderNo}` : "";
  return <TrackOrder key={given} given={given} help={help} />;
}

/** Order number + phone number → where the order is (PDF 07). */
export function TrackOrder({ given = "", help }: Props & { given?: string }) {
  const titleId = useId();
  const [orderNo, setOrderNo] = useState(given);
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<TrackedOrder | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const fail = (next: Errors) => {
      setErrors(next);
      setFound(null);
      focusFirstError(form);
    };
    const number = normalizePhone(phone);
    if (!orderNo.trim() || !number) {
      fail({ orderNo: orderNo.trim() ? undefined : t.errors.orderNo, phone: number ? undefined : en.auth.errors.phone });
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      setFound(await trackOrder(orderNo, number));
      // On phones the answer is below the form.
      requestAnimationFrame(() => document.getElementById(titleId)?.focus());
    } catch (err) {
      const fields = fieldErrors(err);
      // These two answers are written for the customer (AM-67).
      const written = isApiError(err) && (err.status === 404 || err.status === 429) && err.message;
      fail(fields.orderNo || fields.phone ? fields : { form: written || userMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="relative overflow-hidden rounded-card border border-border bg-green-50 px-4 py-7 md:px-8">
        <BannerCurves />
        <div className="relative">
          <h1 className="text-24 font-bold text-ink md:text-28">{t.title}</h1>
          <p className="mt-1 text-15 text-muted">{t.text}</p>
          <form
            noValidate
            onSubmit={submit}
            className="mt-[18px] grid items-start gap-3 md:grid-cols-[minmax(0,302px)_minmax(0,302px)_auto] md:justify-start"
          >
            <TextInput
              aria-label={t.orderNo}
              placeholder={t.orderNoPlaceholder}
              maxLength={30}
              autoComplete="off"
              required
              value={orderNo}
              onChange={(e) => setOrderNo(e.target.value)}
              error={errors.orderNo}
            />
            <PhoneInput
              aria-label={en.auth.phone}
              placeholder={en.auth.phonePlaceholder}
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              error={errors.phone}
            />
            <Button
              type="submit"
              disabled={busy}
              iconStart={<Search size={16} strokeWidth={2} aria-hidden="true" />}
              className="md:h-[46px]"
            >
              {t.submit}
            </Button>
          </form>
          {errors.form ? (
            <Alert tone="error" className="mt-3 max-w-[616px]">
              {errors.form}
            </Alert>
          ) : null}
        </div>
      </section>
      {found ? (
        <div className="mt-5 grid gap-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <TimelineCard {...found} titleId={titleId} />
          <div className="flex min-w-0 flex-col gap-5">
            <ItemsCard order={found.order} />
            {help}
          </div>
        </div>
      ) : (
        <div className="mt-5">{help}</div>
      )}
    </>
  );
}
