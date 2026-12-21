"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { User } from "lucide-react";
import { PlaceFields } from "@/components/account/PlaceFields";
import { CartEmpty, CartPending } from "@/components/cart/shared";
import { CardFields, type CardForm } from "@/components/payment/CardFields";
import { Alert, Button, Checkbox, Chip, OptionCard, PhoneInput, Textarea, TextInput } from "@/components/ui";
import { routes, signInPath } from "@/config/store";
import { en } from "@/i18n/en";
import { addressText, useAddresses } from "@/lib/addresses";
import { api, isApiError, userMessage } from "@/lib/api";
import type { AddressLabel } from "@/lib/api/address-types";
import type { Cart } from "@/lib/api/cart-types";
import type { CheckoutOptions, PaymentMethod, PlacedOrder } from "@/lib/api/checkout-types";
import { isEmail, normalizePhone } from "@/lib/auth";
import { keepFailure, reportPaid } from "@/lib/card-payment";
import { deliverTo, forgetNotices, loadCart, showCart, useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { fieldErrors, focusFirstError } from "@/lib/forms";
import { formatTaka } from "@/lib/format";
import { keepConfirmation } from "@/lib/order";
import { usePlaces } from "@/lib/places";
import { useSession } from "@/lib/session";
import { OrderBox } from "./OrderBox";

const t = en.checkout;
const a = en.account.addresses;
const FORM_ID = "checkout-form";
const TERMS_ID = "checkout-terms";
const LABELS: AddressLabel[] = ["HOME", "OFFICE", "OTHER"];

const tags: Record<PaymentMethod, ReactNode> = {
  COD: "COD",
  BKASH: <span className="text-bkash">bKash</span>,
  NAGAD: <span className="text-rust">Nagad</span>,
  CARD: "VISA",
};

type Values = {
  /** null until typed: the account or the saved address fills in these three. */
  name: string | null;
  phone: string | null;
  email: string | null;
  divisionId: string;
  districtId: string;
  thanaId: string;
  addressLine: string;
  saveAddress: boolean;
  label: AddressLabel;
  note: string;
  terms: boolean;
};

const EMPTY: Values = {
  name: null,
  phone: null,
  email: null,
  divisionId: "",
  districtId: "",
  thanaId: "",
  addressLine: "",
  saveAddress: false,
  label: "HOME",
  note: "",
  terms: false,
};

type Errors = Partial<Record<keyof Values | "form", string>>;

/**
 * Checkout, step 2 of the order (PDF 05), for guests and customers. Next.js keeps a page alive after
 * leaving it, so a placed order starts a fresh form for the next one.
 */
export function CheckoutPage({ options }: { options: CheckoutOptions }) {
  const [visit, setVisit] = useState(0);
  const placed = useRef(false);

  useEffect(
    () => () => {
      if (!placed.current) return;
      placed.current = false;
      setVisit((n) => n + 1);
    },
    [],
  );

  return (
    <Checkout
      key={visit}
      options={options}
      onPlaced={() => {
        placed.current = true;
      }}
    />
  );
}

function Checkout({ options, onPlaced }: { options: CheckoutOptions; onPlaced: () => void }) {
  const router = useRouter();
  const session = useSession();
  const { cart: currentCart, zone, pending, failed } = useCart();
  /** While the card is charged, the order stays on the screen; the cart itself is empty by then. */
  const [ordered, setOrdered] = useState<Cart | null>(null);
  const cart = ordered ?? currentCart;
  const customer = session.customer;
  const saved = useAddresses(session.status === "customer");
  const [chosenId, setChosenId] = useState<number | "new" | null>(null);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [method, setMethod] = useState(options.paymentMethods.find((m) => m.available)?.method);
  const [busy, setBusy] = useState(false);
  const card = useRef<CardForm>(null);
  const places = usePlaces(values.divisionId, values.districtId);
  // Sending the same id again returns the same order, so a lost answer never orders twice.
  const checkoutId = useRef<string>(undefined);
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The default address comes first in the list.
  const address =
    chosenId === "new" ? null : (saved.addresses?.find((x) => x.id === chosenId) ?? saved.addresses?.[0] ?? null);
  const loadingAddresses = session.status === "customer" && saved.addresses === null && !saved.error;
  const name = values.name ?? address?.recipientName ?? customer?.name ?? "";
  const phone = values.phone ?? address?.phone ?? customer?.phone ?? "";
  const email = values.email ?? customer?.email ?? "";
  const thanaId = address?.thana.id ?? (Number(values.thanaId) || null);

  useEffect(() => deliverTo(thanaId), [thanaId]);
  useEffect(() => {
    clearTimeout(leaving.current);
    // A moment later, so that mounting twice (React in development) does not drop an unseen message.
    return () => {
      leaving.current = setTimeout(() => {
        deliverTo(null);
        forgetNotices();
      });
    };
  }, []);

  function change(next: Partial<Values>) {
    setValues((v) => ({ ...v, ...next }));
    setErrors((e) => ({ ...e, form: undefined, ...Object.fromEntries(Object.keys(next).map((k) => [k, undefined])) }));
  }

  function chooseAddress(id: number | "new") {
    setChosenId(id);
    // Name and phone belong to the address.
    change({ name: null, phone: null });
  }

  /** The order exists now. If the card does not work, the confirmation page offers another try. */
  async function payByCard({ order: { orderNo }, confirmationToken: token, payment }: PlacedOrder) {
    if (!payment) return keepFailure(orderNo, en.payment.notStarted);
    const failure = card.current ? await card.current.pay(orderNo, payment.clientSecret) : en.payment.failed;
    if (failure) keepFailure(orderNo, failure);
    else await reportPaid(orderNo, token);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || pending > 0 || !cart?.summary.canCheckout) return;
    const form = e.currentTarget;
    const number = normalizePhone(phone);
    const found: Errors = {
      name: name.trim().length < 2 ? a.errors.recipientName : undefined,
      phone: number ? undefined : en.auth.errors.phone,
      email: email.trim() && !isEmail(email.trim()) ? en.auth.errors.email : undefined,
      ...(address
        ? {}
        : {
            divisionId: values.divisionId ? undefined : a.errors.division,
            districtId: values.districtId ? undefined : a.errors.district,
            thanaId: values.thanaId ? undefined : a.errors.thana,
            addressLine: values.addressLine.trim().length < 5 ? a.errors.addressLine : undefined,
          }),
      terms: values.terms ? undefined : t.acceptTerms,
    };
    setErrors(found);
    const wrong = Object.entries(found).filter(([, message]) => message);
    if (wrong.length > 0) {
      if (wrong[0][0] === "terms") document.getElementById(TERMS_ID)?.focus();
      else focusFirstError(form);
      return;
    }
    // Without the delivery charge the total on the page is not the one to confirm.
    if (cart.summary.deliveryCharge === null) return setErrors({ form: t.zoneFailed });

    setBusy(true);
    checkoutId.current ??= crypto.randomUUID();
    try {
      if (method === "CARD") {
        const wrong = card.current ? await card.current.check() : en.payment.notReady;
        if (wrong) {
          setBusy(false);
          return setErrors({ form: wrong });
        }
      }
      const { data } = await api.post<PlacedOrder>("/checkout", {
        checkoutId: checkoutId.current,
        name: name.trim(),
        phone: number,
        email: email.trim() || undefined,
        address: address
          ? { addressId: address.id }
          : {
              divisionId: Number(values.divisionId),
              districtId: Number(values.districtId),
              thanaId: Number(values.thanaId),
              addressLine: values.addressLine.trim(),
              ...(customer && values.saveAddress ? { saveAddress: { label: values.label } } : {}),
            },
        paymentMethod: method,
        note: values.note.trim() || undefined,
        acceptTerms: true,
        expectedTotal: cart.summary.total,
      });
      keepConfirmation(data.order.orderNo, data.confirmationToken);
      onPlaced();
      if (data.order.status === "AWAITING_PAYMENT") {
        setOrdered(cart);
        // Reloading while the bank asks opens the order, not a checkout with an empty cart.
        window.history.replaceState(null, "", routes.confirmation(data.order.orderNo));
        await payByCard(data);
      }
      // Replaces the form in the history: going back must not show an order that is already placed.
      router.replace(routes.confirmation(data.order.orderNo));
    } catch (err) {
      setBusy(false);
      if (!isApiError(err)) return setErrors({ form: userMessage(err) });
      // The login has ended, and with it this cart.
      if (err.isUnauthorized) return window.location.assign(signInPath(routes.checkout));
      const byField = Object.fromEntries(
        Object.entries(fieldErrors(err)).map(([path, message]) => [path.replace(/^address\./, ""), message]),
      );
      const fields = Object.keys(byField);
      if (fields.length > 0 && fields.every((field) => field in EMPTY)) {
        setErrors(byField);
        return focusFirstError(form);
      }
      const newCart = (err.details as { cart?: Cart } | null | undefined)?.cart;
      if (newCart) showCart(newCart);
      else if (err.status === 409) void loadCart();
      // A coupon that no longer works is explained at the coupon box.
      setErrors(newCart?.couponRemoved ? {} : { form: userMessage(err) });
    }
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="rounded-card border border-border bg-white p-4 md:p-6">{cart ? <CartEmpty /> : <CartPending />}</div>
    );
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_419px] xl:gap-6">
      <form id={FORM_ID} onSubmit={submit} noValidate aria-busy={busy} className="flex min-w-0 flex-col gap-[18px]">
        {session.status === "guest" ? (
          <Alert tone="info" icon={<User size={16} strokeWidth={2} aria-hidden="true" />}>
            {t.orderedBefore}{" "}
            <Link href={signInPath(routes.checkout)} className="font-semibold hover:underline">
              {t.login}
            </Link>{" "}
            {t.orGuest}
          </Alert>
        ) : null}

        <Step title={t.deliveryTitle}>
          {loadingAddresses ? (
            <p role="status" className="text-15 text-muted">
              {en.home.loading}
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {saved.addresses && saved.addresses.length > 0 ? (
                <fieldset className="md:col-span-2">
                  <legend className="mb-2 text-15 font-semibold text-ink">{a.title}</legend>
                  <div className="grid gap-3 md:grid-cols-2">
                    {saved.addresses.map((x) => (
                      <OptionCard
                        key={x.id}
                        name="address"
                        align="top"
                        checked={address?.id === x.id}
                        onChange={() => chooseAddress(x.id)}
                        title={a.labels[x.label]}
                        description={addressText(x)}
                      />
                    ))}
                    <OptionCard
                      name="address"
                      align="top"
                      checked={address === null}
                      onChange={() => chooseAddress("new")}
                      title={a.add}
                      description={t.newAddressText}
                    />
                  </div>
                </fieldset>
              ) : null}
              <TextInput
                label={a.recipientName}
                required
                autoComplete="name"
                maxLength={100}
                value={name}
                onChange={(e) => change({ name: e.target.value })}
                error={errors.name}
              />
              <PhoneInput
                label={en.auth.phone}
                required
                placeholder={en.auth.phonePlaceholder}
                value={phone}
                onChange={(e) => change({ phone: e.target.value })}
                error={errors.phone}
              />
              {address ? null : <PlaceFields places={places} values={values} onChange={change} errors={errors} />}
              <TextInput
                type="email"
                label={
                  <>
                    {en.auth.email} <Optional />
                  </>
                }
                autoComplete="email"
                maxLength={191}
                placeholder={en.auth.emailPlaceholder}
                value={email}
                onChange={(e) => change({ email: e.target.value })}
                error={errors.email}
              />
              {address ? null : (
                <Textarea
                  label={a.addressLine}
                  required
                  rows={2}
                  placeholder={a.addressLinePlaceholder}
                  autoComplete="street-address"
                  maxLength={255}
                  value={values.addressLine}
                  onChange={(e) => change({ addressLine: e.target.value })}
                  error={errors.addressLine}
                  className="md:col-span-2"
                />
              )}
              {customer && !address ? (
                <div className="flex min-h-[34px] flex-wrap items-center gap-x-5 gap-y-3 md:col-span-2">
                  <Checkbox
                    label={t.saveAddress}
                    checked={values.saveAddress}
                    onChange={(e) => change({ saveAddress: e.target.checked })}
                  />
                  {values.saveAddress ? (
                    <div role="group" aria-label={a.label} className="flex gap-2">
                      {LABELS.map((label) => (
                        <Chip key={label} selected={values.label === label} onClick={() => change({ label })}>
                          {a.labels[label]}
                        </Chip>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
              {places.failed ? <Retry text={a.errors.places} onRetry={places.retry} /> : null}
            </div>
          )}
        </Step>

        <Step title={t.zoneTitle}>
          {thanaId === null ? <p className="mb-3 text-14 text-muted">{t.zoneHint}</p> : null}
          <fieldset>
            <legend className="sr-only">{t.zoneLegend}</legend>
            <div className="grid gap-3 md:grid-cols-2">
              {options.zones.map((z) => (
                <OptionCard
                  key={z.id}
                  name="zone"
                  // The address decides; the cards only show it.
                  checked={zone?.id === z.id}
                  readOnly
                  disabled={zone?.id !== z.id}
                  title={z.nameEn}
                  description={t.zoneText(z.etaEn, formatTaka(z.charge))}
                  aside={formatTaka(z.charge)}
                />
              ))}
            </div>
          </fieldset>
          {failed && thanaId !== null && pending === 0 ? (
            <Retry text={t.zoneFailed} onRetry={() => void loadCart()} className="mt-3" />
          ) : null}
        </Step>

        <Step title={t.paymentTitle}>
          <fieldset>
            <legend className="sr-only">{t.paymentLegend}</legend>
            <div className="flex flex-col gap-2.5">
              {options.paymentMethods.map((m) => (
                <OptionCard
                  key={m.method}
                  name="payment"
                  value={m.method}
                  checked={method === m.method}
                  onChange={() => setMethod(m.method)}
                  disabled={!m.available}
                  title={m.nameEn}
                  description={m.available ? m.descriptionEn : t.comingSoon}
                  tag={tags[m.method]}
                />
              ))}
            </div>
          </fieldset>
          {method === "CARD" && options.stripePublishableKey ? (
            <div className="mt-2.5 rounded-lg border border-border p-4 md:p-5">
              <CardFields publishableKey={options.stripePublishableKey} amount={cart.summary.total} ref={card} />
            </div>
          ) : null}
          {method === "COD" ? (
            <Alert tone="success" className="mt-2.5">
              {t.codNote}
            </Alert>
          ) : null}
        </Step>

        <Step
          title={
            <>
              {t.noteTitle} <Optional />
            </>
          }
        >
          <Textarea
            aria-label={t.noteTitle}
            placeholder={t.notePlaceholder}
            maxLength={500}
            value={values.note}
            onChange={(e) => change({ note: e.target.value })}
            error={errors.note}
          />
        </Step>
      </form>

      <OrderBox
        formId={FORM_ID}
        termsId={TERMS_ID}
        cart={cart}
        zoneName={zone?.nameEn}
        pending={pending > 0}
        busy={busy}
        terms={values.terms}
        onTerms={(terms) => change({ terms })}
        termsError={errors.terms}
        error={errors.form}
      />
    </div>
  );
}

function Step({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-card border border-border bg-white p-4 md:p-6">
      <h2 className="mb-4 text-18 font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}

function Optional() {
  return <span className="font-sans text-15 font-normal text-muted">({t.optional})</span>;
}

function Retry({ text, onRetry, className }: { text: string; onRetry: () => void; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-3 md:col-span-2", className)}>
      <Alert tone="error" className="flex-1">
        {text}
      </Alert>
      <Button variant="outline" onClick={onRetry}>
        {en.account.tryAgain}
      </Button>
    </div>
  );
}
