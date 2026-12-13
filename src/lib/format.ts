/** Taka amount, e.g. 640 → "৳640", 125000 → "৳1,25,000" (South Asian grouping). */
export function formatTaka(amount: number): string {
  return `৳${amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}
