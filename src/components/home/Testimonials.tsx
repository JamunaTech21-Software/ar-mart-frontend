import { RatingStars } from "@/components/ui";
import { en } from "@/i18n/en";
import type { Testimonial } from "@/lib/api/home-types";
import { SectionHeader } from "./SectionHeader";

/** Customer quotes, three across (PDF 01). */
export function Testimonials({ testimonials }: { testimonials: Testimonial[] }) {
  return (
    <>
      <SectionHeader title={en.home.testimonials} />
      <ul className="grid gap-grid-gap-mobile md:gap-grid-gap lg:grid-cols-3">
        {testimonials.slice(0, 3).map((item) => (
          <li key={item.id}>
            <figure className="flex h-full min-h-[179px] flex-col rounded-card border border-border bg-white p-5">
              <RatingStars average={item.rating} />
              <blockquote className="mt-2.5 mb-3 text-15 text-ink">“{item.quoteEn ?? item.quoteBn}”</blockquote>
              <figcaption className="mt-auto flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-pill bg-green-100 text-14 font-bold text-green-800"
                >
                  {Array.from(item.authorName)[0]}
                </span>
                <span className="min-w-0 leading-snug">
                  <span className="block text-15 font-semibold text-ink">{item.authorName}</span>
                  <span className="block text-13 text-muted">{item.locationEn ?? item.locationBn}</span>
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </>
  );
}
