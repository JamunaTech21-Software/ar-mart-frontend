"use client";

import { Select } from "@/components/ui";
import { en } from "@/i18n/en";
import type { Place } from "@/lib/api/address-types";
import type { usePlaces } from "@/lib/places";

const t = en.account.addresses;

type PlaceValues = { divisionId: string; districtId: string; thanaId: string };

type PlaceFieldsProps = {
  places: ReturnType<typeof usePlaces>;
  values: PlaceValues;
  onChange: (next: Partial<PlaceValues>) => void;
  errors: Partial<Record<keyof PlaceValues, string>>;
};

/** Division → district → thana (PDF 05). A new choice clears the ones after it. */
export function PlaceFields({ places, values, onChange, errors }: PlaceFieldsProps) {
  return (
    <>
      <PlaceSelect
        label={t.division}
        list={places.divisions}
        value={values.divisionId}
        onChange={(divisionId) => onChange({ divisionId, districtId: "", thanaId: "" })}
        error={errors.divisionId}
      />
      <PlaceSelect
        label={t.district}
        list={places.districts}
        value={values.districtId}
        onChange={(districtId) => onChange({ districtId, thanaId: "" })}
        disabled={!values.divisionId}
        error={errors.districtId}
      />
      <PlaceSelect
        label={t.thana}
        list={places.thanas}
        value={values.thanaId}
        onChange={(thanaId) => onChange({ thanaId })}
        disabled={!values.districtId}
        error={errors.thanaId}
      />
    </>
  );
}

type PlaceSelectProps = {
  label: string;
  list: { places: Place[]; loading: boolean };
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
  error?: string;
};

function PlaceSelect({ label, list, value, onChange, disabled, error }: PlaceSelectProps) {
  // Until the list is there the saved choice has no option, so the first one shows "Loading…".
  return (
    <Select
      label={label}
      required
      value={list.loading ? "" : value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled || list.loading}
      error={error}
    >
      <option value="" disabled>
        {list.loading ? en.home.loading : t.choose}
      </option>
      {list.places.map((p) => (
        <option key={p.id} value={p.id}>
          {p.nameEn}
        </option>
      ))}
    </Select>
  );
}
