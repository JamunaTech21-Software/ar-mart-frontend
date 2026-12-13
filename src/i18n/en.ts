/**
 * All UI strings live here (CLAUDE.md rule 4) so a Bangla file can be added later
 * with the same shape. Components must not hard-code user-facing text.
 */
export const en = {
  site: {
    name: "AR Mart",
    tagline: "Your Trusted Online Shop",
    description:
      "Your trusted online shop: quality spices and everyday groceries, delivered across Bangladesh.",
  },
} as const;

export type Messages = typeof en;
