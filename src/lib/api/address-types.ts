export type Place = { id: number; nameBn: string; nameEn: string };

export type AddressLabel = "HOME" | "OFFICE" | "OTHER";

/** Saved address (GET /api/v1/me/addresses, AM-45): the default one first, then the newest. */
export type Address = {
  id: number;
  label: AddressLabel;
  recipientName: string;
  phone: string;
  division: Place;
  district: Place;
  thana: Place & { isCityArea: boolean };
  addressLine: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
};
