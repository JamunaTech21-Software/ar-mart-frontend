import { ButtonLink } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";

/** "Buy a combo" box under the filters: a fixed link to the combo category (PDF 02, AM-25 note). */
export function ComboPromo() {
  const [line1, line2] = en.listing.comboPromo;
  return (
    <aside className="relative h-[139px] overflow-hidden rounded-card border border-border bg-peach-50 px-5 pt-[18px]">
      <span
        aria-hidden="true"
        className="absolute top-[18px] -left-[53px] h-[239px] w-[347px] rounded-[50%] border-t-18 border-orange/60"
      />
      <p className="relative font-display text-18 leading-[27px] font-bold text-ink">
        {line1}
        <br />
        {line2}
      </p>
      <ButtonLink href={routes.combos} variant="accent" size="sm" className="relative mt-3">
        {en.listing.comboPromoCta}
      </ButtonLink>
    </aside>
  );
}
