import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BestSellers } from "@/components/home/BestSellers";
import { BrandBanner } from "@/components/home/BrandBanner";
import { ComboOffers } from "@/components/home/ComboOffers";
import { FlashSalePanel } from "@/components/home/FlashSalePanel";
import { Hero } from "@/components/home/Hero";
import { HomeCategories } from "@/components/home/HomeCategories";
import { JustForYou } from "@/components/home/JustForYou";
import { SectionHeader } from "@/components/home/SectionHeader";
import { Testimonials } from "@/components/home/Testimonials";
import { TrustStrip } from "@/components/home/TrustStrip";
import { Alert } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import type { HomeSection } from "@/lib/api/home-types";
import { cn } from "@/lib/cn";
import { getHome } from "@/lib/data/home";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: en.home.title,
  description: en.site.description,
  path: routes.home,
  absoluteTitle: true,
});

/** Space above each section, measured from PDF 01 and PDF 10 (phones); most sections use the default. */
const SPACING: Partial<Record<HomeSection["key"], string>> = {
  TRUST_STRIP: "mt-[22px]",
  CATEGORIES: "mt-[13px] md:mt-[27px]",
  FLASH_SALE: "mt-5 md:mt-[50px]",
  BEST_SELLERS: "mt-[17px] md:mt-[50px]",
};
const DEFAULT_SPACING = "mt-[50px]";

/** The phone design (PDF 10) has only these sections; the others appear from 768px up. */
const ON_PHONES = new Set<HomeSection["key"]>(["HERO", "CATEGORIES", "FLASH_SALE", "BEST_SELLERS"]);

/** Anchors used by the tab bar and the "Flash sale" nav link (config/store.ts). */
const ANCHORS: Partial<Record<HomeSection["key"], string>> = { CATEGORIES: "categories", FLASH_SALE: "flash-sale" };

/** Home page (PDF 01): the sections the admin switched on, in the admin's order. */
export default async function HomePage() {
  const home = await getHome();
  return (
    // PDF 01 has a white page; the phone design (PDF 10) keeps the cream background.
    <div className="md:bg-white">
      <div className="page-container pt-3.5 pb-10 md:pt-6 md:pb-[72px]">
        <h1 className="sr-only">{en.home.title}</h1>
        {home ? (
          home.sections.map((section, i) => (
            <section
              key={section.key}
              id={ANCHORS[section.key]}
              className={cn(
                "scroll-mt-5",
                i > 0 && (SPACING[section.key] ?? DEFAULT_SPACING),
                !ON_PHONES.has(section.key) && "max-md:hidden",
              )}
            >
              {renderSection(section)}
            </section>
          ))
        ) : (
          <Alert tone="error">{en.errors.network}</Alert>
        )}
      </div>
    </div>
  );
}

function renderSection(section: HomeSection): ReactNode {
  switch (section.key) {
    case "HERO":
      return <Hero slides={section.slides} promoTiles={section.promoTiles} />;
    case "TRUST_STRIP":
      return <TrustStrip badges={section.badges} />;
    case "CATEGORIES":
      return <HomeCategories tiles={section.tiles} />;
    case "FLASH_SALE":
      return <FlashSalePanel flashSale={section.flashSale} />;
    case "BEST_SELLERS":
      return <BestSellers products={section.products} />;
    case "BRAND_BANNER":
      return <BrandBanner banner={section.banner} />;
    case "COMBO_OFFERS":
      return <ComboOffers products={section.products} />;
    case "JUST_FOR_YOU":
      return (
        <>
          <SectionHeader title={en.home.justForYou} />
          <JustForYou products={section.products} hasMore={section.hasMore} />
        </>
      );
    case "TESTIMONIALS":
      return <Testimonials testimonials={section.testimonials} />;
    default:
      // A section type added to the API later is skipped until the page supports it.
      return null;
  }
}
