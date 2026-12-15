import Image from "next/image";
import { ButtonLink } from "@/components/ui";
import type { BrandBannerContent } from "@/lib/api/home-types";
import { splitHeadline } from "@/lib/headline";

/** Light green banner with up to four product photos and two decorative curves (PDF 01). */
export function BrandBanner({ banner }: { banner: BrandBannerContent }) {
  const [line1, line2] = splitHeadline(banner.headlineEn);
  return (
    <div className="relative flex min-h-[257px] flex-col justify-center gap-6 overflow-hidden rounded-card border border-border bg-green-50 px-5 py-8 md:px-12 xl:flex-row xl:items-center xl:justify-between">
      <span
        aria-hidden="true"
        className="absolute -bottom-[120px] -left-[47px] h-[239px] w-[347px] rounded-[50%] border-t-18 border-orange/60"
      />
      <span
        aria-hidden="true"
        className="absolute -top-[113px] -right-[75px] size-[415px] rounded-pill border-24 border-lime/50"
      />
      <div className="relative">
        <h2 className="text-24 font-bold text-green-800 md:text-36">
          {line1}
          {line2 ? <span className="block text-red">{line2}</span> : null}
        </h2>
        {banner.textEn ? <p className="mt-2 text-15 text-muted">{banner.textEn}</p> : null}
        <ButtonLink href={banner.linkUrl} size="pillSm" className="mt-5">
          {banner.ctaLabelEn}
        </ButtonLink>
      </div>
      <ul aria-hidden="true" className="relative grid grid-cols-4 gap-2.5 md:flex md:gap-3.5">
        {banner.imageUrls.slice(0, 4).map((url, i) => (
          <li
            key={`${url}-${i}`}
            className="relative aspect-square overflow-hidden rounded-card border-3 border-white bg-white shadow-card md:w-32"
          >
            <Image src={url} alt="" fill sizes="128px" className="object-cover" />
          </li>
        ))}
      </ul>
    </div>
  );
}
