import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { ChevronRight, Leaf } from "lucide-react";
import { ButtonLink, ProductBadge } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { HeroSlide, PromoTile } from "@/lib/api/home-types";
import { splitHeadline } from "@/lib/headline";
import { HeroSlider } from "./HeroSlider";

/**
 * Hero (PDF 01): slider (800 × 403) with two promo tiles beside it. Below 1280px the slider takes the
 * full width and the tiles sit under it. Phones follow PDF 10: 180px tall, a 120px photo card over two
 * curves, no subtitle, no tiles.
 */
export function Hero({ slides, promoTiles }: { slides: HeroSlide[]; promoTiles: PromoTile[] }) {
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[800fr_372fr]">
      {slides.length > 0 ? (
        <HeroSlider>
          {slides.map((slide, i) => (
            <Slide key={slide.id} slide={slide} first={i === 0} />
          ))}
        </HeroSlider>
      ) : null}
      {promoTiles.length > 0 ? (
        <div className="grid gap-5 max-md:hidden md:grid-cols-2 xl:grid-cols-1">
          {promoTiles.slice(0, 2).map((tile) => (
            <Link
              key={tile.linkUrl + tile.imageUrl}
              href={tile.linkUrl}
              className="group relative h-[191.5px] overflow-hidden rounded-card border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Image
                src={tile.imageUrl}
                alt={tile.altEn}
                fill
                sizes="(min-width: 1280px) 372px, 50vw"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Slide({ slide, first }: { slide: HeroSlide; first: boolean }) {
  const [line1, line2] = splitHeadline(slide.headlineEn);
  return (
    <>
      {/* Phone: green ring and orange curve behind the photo and the text (PDF 10). */}
      <span
        aria-hidden="true"
        className="absolute -top-[120px] left-5 size-[420px] rounded-pill border-26 border-lime/40 md:hidden"
      />
      <span
        aria-hidden="true"
        className="absolute top-[59px] -left-[47px] h-[239px] w-[347px] rounded-[50%] border-t-18 border-orange/60 md:hidden"
      />
      <SlidePhoto slide={slide} first={first} />
      {/* Desktop: orange curve in the bottom-left corner (PDF 01). */}
      <span
        aria-hidden="true"
        className="absolute top-[291px] -left-[59px] h-[224px] w-[358px] rounded-[50%] border-t-20 border-orange/60 max-md:hidden"
      />
      <div className="relative flex h-full flex-col items-start pt-[22px] pl-5 md:pt-9 md:pl-11">
        <ProductBadge
          kind="pureNatural"
          icon={<Leaf size={13} strokeWidth={2} aria-hidden="true" className="max-md:hidden" />}
        />
        <h2 className="mt-2 font-bold text-ink md:mt-3">
          <span className="block text-20 leading-tight md:text-42 md:leading-[1.2]">{line1}</span>
          {line2 ? (
            <span className="mt-2 inline-block -rotate-[1.5deg] rounded-[4px_14px_6px_18px] bg-red px-2.5 py-[5px] text-15 leading-[1.35] text-white md:mt-2 md:rounded-[6px_18px_8px_22px] md:px-5 md:py-2.5 md:text-24 md:leading-tight">
              {line2}
            </span>
          ) : null}
        </h2>
        {slide.subtitleEn ? (
          <p className="mt-4 max-w-[320px] text-15 text-muted max-md:hidden">{slide.subtitleEn}</p>
        ) : null}
        <div className="mt-3 flex gap-3 md:absolute md:bottom-[70px] md:mt-0">
          {slide.linkUrl ? (
            <ButtonLink
              href={slide.linkUrl}
              size="hero"
              className="uppercase"
              iconEnd={<ChevronRight size={18} strokeWidth={2.25} aria-hidden="true" className="max-md:hidden" />}
            >
              {slide.ctaLabelEn ?? en.home.shopNow}
            </ButtonLink>
          ) : null}
          <span className="max-md:hidden">
            <ButtonLink href={routes.offers} size="hero" variant="outline">
              {en.home.viewOffers}
            </ButtonLink>
          </span>
        </div>
      </div>
    </>
  );
}

/**
 * Phones show only the product photo inside the 800 × 800 artwork: it sits at x 300–720, y 340–760, so
 * the image is enlarged to 800/420 of the card and shifted by 300/420 and 340/420.
 *
 * Only the photo for the current screen size is downloaded; the first slide loads at once (LCP).
 */
function SlidePhoto({ slide, first }: { slide: HeroSlide; first: boolean }) {
  const common = { alt: "", loading: first ? "eager" : "lazy", fetchPriority: first ? "high" : "auto" } as const;
  const { props: desktop } = getImageProps({
    ...common,
    src: slide.desktopImageUrl,
    width: 1600,
    height: 640,
    sizes: "(min-width: 1280px) 1008px, 100vw",
  });
  const { props: mobile } = getImageProps({
    ...common,
    src: slide.mobileImageUrl,
    width: 800,
    height: 800,
    sizes: "230px",
  });
  return (
    <picture className="max-md:absolute max-md:top-[29px] max-md:right-5 max-md:size-[120px] max-[389px]:top-[39px] max-[389px]:size-[100px] max-md:overflow-hidden max-md:rounded-card">
      <source media="(min-width: 768px)" srcSet={desktop.srcSet} sizes={desktop.sizes} />
      <img
        {...mobile}
        alt=""
        className="absolute max-md:top-[-80.95%] max-md:left-[-71.43%] max-md:h-auto max-md:w-[190.48%] max-md:max-w-none md:inset-0 md:h-full md:w-full md:object-cover md:object-right md:max-lg:object-[72%_50%]"
      />
    </picture>
  );
}
