import Link from "next/link";
import { ChevronRight } from "lucide-react";

/** Section title with the green accent bar, and an optional "see all" link on the right (PDF 01). */
export function SectionHeader({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-4 md:mb-[22px]">
      <h2 className="flex items-center gap-3 text-18 leading-[26px] font-bold text-ink md:text-24 md:leading-[26px]">
        <span
          aria-hidden="true"
          className="h-[26px] w-1.5 shrink-0 rounded-pill bg-linear-to-b from-leaf to-primary max-md:hidden"
        />
        {title}
      </h2>
      {href && linkLabel ? (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1.5 text-15 font-semibold text-green-800 hover:text-primary"
        >
          {linkLabel}
          <ChevronRight size={14} strokeWidth={2.25} aria-hidden="true" className="max-md:hidden" />
        </Link>
      ) : null}
    </div>
  );
}
