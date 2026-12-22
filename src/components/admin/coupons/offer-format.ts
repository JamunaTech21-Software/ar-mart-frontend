import { en } from "@/i18n/en";
import type { AdminOfferRow } from "@/lib/api/admin-types";
import { formatTaka } from "@/lib/format";

const t = en.admin.coupons;
const ZONE = "Asia/Dhaka";

/** "10% off", "৳50 off", "Free delivery", "15% off · flash sale" (PDF 19). */
export function discountText(o: Pick<AdminOfferRow, "type" | "amount">): string {
  switch (o.type) {
    case "PERCENT":
      return t.percentOff(o.amount);
    case "FIXED":
      return t.takaOff(formatTaka(o.amount));
    case "FREE_DELIVERY":
      return t.freeDelivery;
    default:
      return t.flashOff(o.amount);
  }
}

const parts = (iso: string, options: Intl.DateTimeFormatOptions) =>
  Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, ...options }).formatToParts(new Date(iso)).map((p) => [p.type, p.value]));

const dayOf = (iso: string) => parts(iso, { day: "numeric", month: "short", year: "numeric" });
const hourOf = (iso: string) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: ZONE, hour: "numeric", minute: "2-digit", hour12: true }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]),
  );
  return { time: p.minute === "00" ? p.hour : `${p.hour}:${p.minute}`, period: p.dayPeriod };
};

/** Bangladesh date of a moment, "2026-12-15", for date fields. */
export const dhakaDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: ZONE });

/** Bangladesh date and time, "2026-12-15T12:00", for datetime-local fields. */
export function dhakaMinute(iso: string): string {
  const p = parts(iso, { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** A field value in Bangladesh time → an ISO moment for the API. */
export const startOfDay = (day: string) => `${day}T00:00:00+06:00`;
export const endOfDay = (day: string) => `${day}T23:59:59+06:00`;
export const atMinute = (value: string) => `${value}:00+06:00`;

/** "1–31 Dec", "15 Nov – 10 Dec", "Today 12–6 PM", "Always", with the year when it is not this year. */
export function validText(startsAt: string | null, endsAt: string | null, now = new Date()): string {
  if (!startsAt && !endsAt) return t.always;
  const year = dayOf(now.toISOString()).year;
  const short = (iso: string) => {
    const d = dayOf(iso);
    return `${d.day} ${d.month}${d.year === year ? "" : ` ${d.year}`}`;
  };
  if (!startsAt) return t.until(short(endsAt as string));
  if (!endsAt) return t.from(short(startsAt));
  const [a, b] = [dayOf(startsAt), dayOf(endsAt)];
  if (dhakaDay(startsAt) === dhakaDay(endsAt)) {
    const [h1, h2] = [hourOf(startsAt), hourOf(endsAt)];
    const hours = h1.period === h2.period ? `${h1.time}–${h2.time} ${h2.period}` : `${h1.time} ${h1.period}–${h2.time} ${h2.period}`;
    const day = dhakaDay(startsAt) === dhakaDay(now.toISOString()) ? t.today : short(startsAt);
    return `${day} ${hours}`;
  }
  if (a.month === b.month && a.year === b.year) return `${a.day}–${b.day} ${b.month}${b.year === year ? "" : ` ${b.year}`}`;
  return `${short(startsAt)} – ${short(endsAt)}`;
}

/** "15 Dec", with the year when it is not this year. */
export function shortDay(iso: string, now = new Date()): string {
  const d = dayOf(iso);
  return `${d.day} ${d.month}${d.year === dayOf(now.toISOString()).year ? "" : ` ${d.year}`}`;
}
