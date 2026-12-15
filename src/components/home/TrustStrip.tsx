import { InfoIcon } from "@/components/ui";
import type { TrustBadge } from "@/lib/api/home-types";

/** Four promises in one bordered strip, separated by thin lines (PDF 01). Two by two on tablets. */
export function TrustStrip({ badges }: { badges: TrustBadge[] }) {
  return (
    // The 1px gaps over the border colour draw the dividers in every column layout.
    <ul className="grid gap-px overflow-hidden rounded-card border border-border bg-border md:grid-cols-2 xl:grid-cols-4">
      {badges.map((badge) => (
        <li key={badge.titleEn} className="flex min-h-[84px] items-center gap-3.5 bg-white px-5 py-3">
          <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-pill border-2 border-primary text-primary">
            <InfoIcon name={badge.icon} size={20} strokeWidth={1.75} />
          </span>
          <span className="min-w-0">
            <span className="block text-15 font-bold text-ink">{badge.titleEn}</span>
            <span className="block text-13 text-muted">{badge.textEn}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
