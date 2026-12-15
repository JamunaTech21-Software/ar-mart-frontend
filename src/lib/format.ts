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

/** Date in Bangladesh time, e.g. "13 Dec 2026". */
export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}
