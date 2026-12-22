"use client";

import { useCallback, useEffect, useState } from "react";
import { api, userMessage } from "@/lib/api";
import type { Address } from "@/lib/api/address-types";
import { en } from "@/i18n/en";
import { showSuccess } from "@/lib/notice";

/** The customer's saved addresses (AM-45). `addresses` is null until they have loaded; guests have none to load. */
export function useAddresses(enabled = true) {
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const { data } = await api.get<Address[]>("/me/addresses");
      setAddresses(data);
      setError(null);
    } catch (err) {
      setError(userMessage(err));
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    // The state changes only after the answer has arrived.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [enabled, reload]);

  /** Marks the card at once; the cards keep their places until the next visit. */
  async function makeDefault(id: number) {
    const before = addresses;
    setError(null);
    setAddresses((list) => list && list.map((a) => ({ ...a, isDefault: a.id === id })));
    try {
      await api.post(`/me/addresses/${id}/default`);
      showSuccess(en.notices.addressDefault);
    } catch (err) {
      setAddresses(before);
      setError(userMessage(err));
    }
  }

  return { addresses, error, reload, makeDefault };
}

/** "House 12, Road 5, Dhanmondi, Dhaka" (PDF 09). */
export const addressText = (a: Pick<Address, "addressLine" | "thana" | "district">) => [a.addressLine, a.thana.nameEn, a.district.nameEn].join(", ");
