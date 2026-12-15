/** Product grid: 2 columns on phones, 3 on tablets, 4 on desktop (plan.md §4.2, PDF 01, 10). */
export const productGrid = "grid grid-cols-2 gap-grid-gap-mobile md:grid-cols-3 md:gap-grid-gap lg:grid-cols-4";

/** One row of four products; on tablets the fourth is hidden so it does not sit alone on a second row. */
export const productRow = `${productGrid} md:max-lg:[&>:nth-child(4)]:hidden`;
