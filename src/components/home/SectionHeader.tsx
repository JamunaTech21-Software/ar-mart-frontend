import Link from "next/link";
import { ChevronRight } from "lucide-react";

type SectionHeaderProps = {
  title: string;
  href?: string;
  linkLabel?: string;
  /** Shorter texts for phones, where PDF 10 differs from PDF 01. */
  mobileTitle?: string;
  mobileLinkLabel?: string;
};

/**
 * Section title with an optional "see all" link on the right. Desktop has the green accent bar and a
 * chevron (PDF 01); phones show the texts only (PDF 10).
 */
export function SectionHeader({ title, href, linkLabel, mobileTitle, mobileLinkLabel }: SectionHeaderProps) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-4 md:mb-[22px]">
      <h2 className="flex items-center gap-3 text-18 leading-[26px] font-bold text-ink md:text-24 md:leading-[26px]">
        <span
          aria-hidden="true"
          className="h-[26px] w-1.5 shrink-0 rounded-pill bg-linear-to-b from-leaf to-primary max-md:hidden"
        />
        <Responsive text={title} mobileText={mobileTitle} />
      </h2>
      {href && linkLabel ? (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1.5 text-14 font-semibold text-green-800 hover:text-primary md:text-15"
        >
          <Responsive text={linkLabel} mobileText={mobileLinkLabel} />
          <ChevronRight size={14} strokeWidth={2.25} aria-hidden="true" className="max-md:hidden" />
        </Link>
      ) : null}
    </div>
  );
}

function Responsive({ text, mobileText }: { text: string; mobileText?: string }) {
  if (!mobileText) return text;
  return (
    <>
      <span className="md:hidden">{mobileText}</span>
      <span className="max-md:hidden">{text}</span>
    </>
  );
}
