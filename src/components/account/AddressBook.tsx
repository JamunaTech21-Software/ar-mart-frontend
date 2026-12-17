"use client";

import { useSearchParams } from "next/navigation";
import { Alert, Button, ButtonLink } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { useAddresses } from "@/lib/addresses";
import type { Customer } from "@/lib/api/auth-types";
import { useSession } from "@/lib/session";
import { AccountCard } from "./AccountCard";
import { AddressForm } from "./AddressForm";
import { SavedAddresses } from "./SavedAddresses";

const t = en.account.addresses;

/** Address book: the list, or the form for ?new=1 and ?edit=<id>. */
export function AddressBook() {
  const params = useSearchParams();
  const { customer } = useSession();
  const edit = params.get("edit");
  if (!customer) return null;
  if (edit) return <EditAddress key={edit} id={Number(edit)} customer={customer} />;
  if (params.has("new")) return <AddressForm key="new" customer={customer} />;
  return <SavedAddresses heading="h1" />;
}

function EditAddress({ id, customer }: { id: number; customer: Customer }) {
  const { addresses, error, reload } = useAddresses();
  const address = addresses?.find((a) => a.id === id);
  if (address) return <AddressForm address={address} customer={customer} />;
  return (
    <AccountCard title={t.editTitle} heading="h1">
      {error ? (
        <>
          <Alert tone="error">{error}</Alert>
          <Button variant="outline" onClick={() => void reload()} className="mt-3.5">
            {en.account.tryAgain}
          </Button>
        </>
      ) : addresses ? (
        <>
          <Alert tone="error">{t.notFound}</Alert>
          <ButtonLink href={routes.addresses} variant="outline" className="mt-3.5">
            {t.back}
          </ButtonLink>
        </>
      ) : (
        <p role="status" className="text-15 text-muted">
          {en.home.loading}
        </p>
      )}
    </AccountCard>
  );
}
