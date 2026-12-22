/** Taka amount, e.g. 640 → "৳640", 125000 → "৳1,25,000" (South Asian grouping). */
export function formatTaka(amount: number): string {
  return `৳${amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Dhaka",
});

const dayFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

/** A plain date such as "2026-12-11" → "11 December". */
export function formatDay(day: string): string {
  return dayFormat.format(new Date(`${day}T00:00:00Z`));
}

const longDateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Dhaka",
});

/** Date in Bangladesh time with the whole month, e.g. "10 December 2026". */
export function formatLongDate(iso: string): string {
  return longDateFormat.format(new Date(iso));
}

/** Day of an order: "10 December", with the year when it is not this year. */
export function formatOrderDay(iso: string): string {
  const [date, today] = [formatLongDate(iso), formatLongDate(new Date().toISOString())];
  const year = today.slice(-5);
  return date.endsWith(year) ? date.slice(0, -5) : date;
}

const momentFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "long",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Dhaka",
});

/** Day and time in Bangladesh, e.g. "10 December, 11:05 AM". */
export function formatMoment(iso: string): string {
  const p = Object.fromEntries(momentFormat.formatToParts(new Date(iso)).map(({ type, value }) => [type, value]));
  return `${p.day} ${p.month}, ${p.hour}:${p.minute} ${p.dayPeriod}`;
}

const hourFormat = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Dhaka" });

const shortMomentFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Dhaka",
});

/** Admin lists: "10 Dec, 3:12 PM" in Bangladesh time, with the year when it is not this year (PDF 13). */
export function formatShortMoment(iso: string, { now = new Date(), withYear = false } = {}): string {
  const parts = (d: Date) => Object.fromEntries(shortMomentFormat.formatToParts(d).map(({ type, value }) => [type, value]));
  const p = parts(new Date(iso));
  const year = !withYear && p.year === parts(now).year ? "" : ` ${p.year}`;
  return `${p.day} ${p.month}${year}, ${p.hour}:${p.minute} ${p.dayPeriod}`;
}

/** Hour of the day in Bangladesh, 0 to 23. */
export function dhakaHour(date: Date): number {
  return Number(hourFormat.format(date));
}

/** Date in Bangladesh time, e.g. "13 Dec 2026". */
export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

/** Admin lists: "10 Dec" in Bangladesh time, with the year when it is not this year (PDF 18). */
export function formatShortDay(iso: string, now = new Date()): string {
  const [date, today] = [formatDate(iso), formatDate(now.toISOString())];
  return date.slice(-4) === today.slice(-4) ? date.slice(0, -5) : date;
}
