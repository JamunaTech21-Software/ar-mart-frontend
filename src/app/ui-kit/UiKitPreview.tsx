"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ChevronRight, Download, Heart, ShoppingCart, Trash2 } from "lucide-react";
import {
  Alert,
  Breadcrumb,
  Button,
  CheckoutSteps,
  Checkbox,
  Chip,
  IconButton,
  OptionCard,
  Pagination,
  PhoneInput,
  ProductBadge,
  QuantityStepper,
  SegmentedControl,
  Select,
  StatusPill,
  Tabs,
  TextInput,
  Textarea,
  Toast,
  Toggle,
} from "@/components/ui";
import { en } from "@/i18n/en";

const t = en.uiKit;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-card bg-white p-5 shadow-card md:p-8">
      <h2 className="mb-5 text-18 font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function UiKitPreview() {
  const [weight, setWeight] = useState(0);
  const [qty, setQty] = useState(1);
  const [qtySm, setQtySm] = useState(2);
  const [published, setPublished] = useState(true);
  const [tab, setTab] = useState("0");
  const [seg, setSeg] = useState("0");

  return (
    <main className="page-container flex flex-col gap-6 py-10">
      <h1 className="text-28 font-bold">{t.title}</h1>

      <Section title="22 · Buttons">
        <div className="flex flex-wrap items-center gap-4">
          <Button iconStart={<ShoppingCart size={18} aria-hidden="true" />}>{en.product.addToCart}</Button>
          <Button variant="accent">{en.product.buyNow}</Button>
          <Button variant="outline">{t.details}</Button>
          <Button variant="text">{t.cancel}</Button>
          <Button variant="danger" iconStart={<Trash2 size={18} aria-hidden="true" />}>
            {t.remove}
          </Button>
          <Button disabled>{en.product.outOfStock}</Button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button size="pill" iconEnd={<ChevronRight size={20} aria-hidden="true" />}>
            {t.shopNow}
          </Button>
          <Button size="sm">{t.save}</Button>
          <Button size="sm" variant="outline" iconStart={<Download size={16} aria-hidden="true" />}>
            {t.export}
          </Button>
          <IconButton label={t.wishlist} icon={<Heart size={18} />} />
          <IconButton label={t.cart} icon={<ShoppingCart size={18} />} badge={3} />
        </div>
      </Section>

      <Section title="23 · Badges">
        <div className="flex flex-wrap items-center gap-2.5">
          <ProductBadge kind="discount" percent={14} />
          <ProductBadge kind="newArrival" />
          <ProductBadge kind="bestSeller" />
          <ProductBadge kind="hotDeal" />
          <ProductBadge kind="preOrder" />
          <ProductBadge kind="pureNatural" />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          {(["pending", "confirmed", "shipped", "delivered", "cancelled", "returned"] as const).map((s) => (
            <StatusPill key={s} status={s} />
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          {t.weights.map((w, i) => (
            <Chip key={w} selected={weight === i} onClick={() => setWeight(i)}>
              {w}
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="24 · Form fields">
        <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
          <TextInput label={t.fullName} required placeholder={t.fullNamePh} />
          <PhoneInput label={t.mobile} required defaultValue="01712345678" hint={t.mobileHint} />
          <Select label={t.district} defaultValue={t.districts[0]}>
            {t.districts.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </Select>
          <TextInput label={t.email} type="email" defaultValue="rahima@" error={t.emailError} />
          <Textarea label={t.address} placeholder={t.addressPh} className="md:col-span-2" />
          <Checkbox label={t.agree} defaultChecked />
          <Toggle label={t.published} checked={published} onCheckedChange={setPublished} />
        </div>
      </Section>

      <Section title="25 · Payment options">
        <fieldset className="flex max-w-[620px] flex-col gap-2.5">
          <legend className="sr-only">{t.payment}</legend>
          {t.payments.map((p, i) => (
            <OptionCard key={p.id} name="payment" value={p.id} defaultChecked={i === 0} title={p.title} description={p.desc} tag={p.tag} />
          ))}
        </fieldset>
      </Section>

      <Section title="26 · Quantity stepper">
        <div className="flex items-center gap-5">
          <QuantityStepper value={qty} onChange={setQty} />
          <QuantityStepper value={qtySm} onChange={setQtySm} size="sm" />
        </div>
      </Section>

      <Section title="32 · Feedback">
        <div className="flex max-w-[640px] flex-col gap-3">
          <Alert tone="success">{t.alerts.success}</Alert>
          <Alert tone="info">{t.alerts.info}</Alert>
          <Alert tone="warning">{t.alerts.warning}</Alert>
          <Alert tone="error">{t.alerts.error}</Alert>
          <Toast message={t.toast} action={<Link href="/cart">{en.cart.viewCart}</Link>} />
        </div>
      </Section>

      <Section title="33 · Navigation">
        <CheckoutSteps current={1} />
        <Tabs
          className="mt-8"
          label={t.tabsLabel}
          value={tab}
          onValueChange={setTab}
          tabs={t.tabs.map((label, i) => ({ id: String(i), label }))}
        />
        <div className="mt-8 flex flex-wrap items-center justify-between gap-6">
          <Breadcrumb items={t.crumbs.map((label, i) => ({ label, href: i < 2 ? "/" : undefined }))} />
          <Pagination page={1} totalPages={3} hrefFor={(n) => `/ui-kit?page=${n}`} />
          <SegmentedControl
            label={t.segmentsLabel}
            value={seg}
            onValueChange={setSeg}
            segments={t.segments.map((label, i) => ({ id: String(i), label }))}
          />
        </div>
      </Section>
    </main>
  );
}
