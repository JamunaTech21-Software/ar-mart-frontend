"use client";

import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { Alert, Button, ButtonLink, OptionCard, ProductBadge } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { addressText, useAddresses } from "@/lib/addresses";
import { AccountCard } from "./AccountCard";

const t = en.account.addresses;

/** "Saved addresses" (PDF 09): the round button makes an address the default, the pencil opens it. */
export function SavedAddresses({ heading }: { heading?: "h1" | "h2" }) {
  const { addresses, error, reload, makeDefault } = useAddresses();

  return (
    <AccountCard
      title={t.title}
      heading={heading}
      action={
        <ButtonLink
          href={routes.newAddress}
          variant="outline"
          size="sm"
          iconStart={<Plus size={16} strokeWidth={2} aria-hidden="true" />}
          className="relative before:absolute before:inset-x-0 before:-inset-y-1.5"
        >
          {t.add}
        </ButtonLink>
      }
    >
      {error ? (
        <Alert tone="error" className="mb-3.5">
          {error}
        </Alert>
      ) : null}
      {addresses === null ? (
        error ? (
          <Button variant="outline" onClick={() => void reload()}>
            {en.account.tryAgain}
          </Button>
        ) : (
          <p role="status" className="text-15 text-muted">
            {en.home.loading}
          </p>
        )
      ) : addresses.length === 0 ? (
        <p className="text-15 text-muted">{t.empty}</p>
      ) : (
        <fieldset>
          <legend className="sr-only">{t.chooseDefault}</legend>
          <div className="grid gap-3 md:grid-cols-2 md:gap-[18px]">
            {addresses.map((a) => (
              <div key={a.id} className="relative">
                <OptionCard
                  name="default-address"
                  align="top"
                  checked={a.isDefault}
                  onChange={() => void makeDefault(a.id)}
                  title={
                    <span className="flex items-center gap-1.5">
                      {t.labels[a.label]}
                      {a.isDefault ? <ProductBadge kind="default" /> : null}
                    </span>
                  }
                  description={addressText(a)}
                  className="h-full"
                />
                <Link
                  href={routes.editAddress(a.id)}
                  aria-label={t.edit(t.labels[a.label], addressText(a))}
                  className="absolute top-0.5 right-1 flex size-11 items-center justify-center rounded-md text-ink hover:text-primary focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary"
                >
                  <Pencil size={16} strokeWidth={2} aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </fieldset>
      )}
    </AccountCard>
  );
}
