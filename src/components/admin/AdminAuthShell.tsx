import type { ReactNode } from "react";
import { en } from "@/i18n/en";
import { currentYear } from "@/lib/data/year";
import { AdminBrand } from "./AdminBrand";

const t = en.admin;

/**
 * Frame of the staff sign-in pages (PDF 11): brand panel on the sidebar green, the form card beside it.
 * Phones have no room for both: a slim green bar with the logo stays above the card.
 */
export async function AdminAuthShell({ children }: { children: ReactNode }) {
  const year = await currentYear();

  return (
    <main className="grid min-h-dvh max-md:grid-rows-[auto_1fr] md:grid-cols-2">
      <div className="relative flex flex-col justify-between overflow-hidden bg-forest px-(--gutter) py-5 md:p-8 lg:p-12">
        <span
          aria-hidden="true"
          className="absolute -top-16 -right-16 size-60 rounded-pill border-20 border-green-800 max-md:hidden lg:-top-[90px] lg:-right-[90px] lg:size-80 lg:border-26 xl:-top-[120px] xl:-right-[120px] xl:size-[420px] xl:border-34"
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-[180px] -left-[90px] h-[300px] w-[420px] rounded-[50%] border-t-22 border-orange/70 max-md:hidden"
        />
        <div className="relative">
          <AdminBrand size="lg" />
        </div>
        <div className="relative max-md:hidden">
          <p className="font-display text-28 font-bold text-white lg:text-34">
            {t.login.headline.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </p>
          <p className="mt-2.5 max-w-[360px] text-15 leading-6 text-green-100">{t.login.intro}</p>
        </div>
        <p className="relative text-13 text-footer-text/70 max-md:hidden">{t.copyright(year)}</p>
      </div>
      <div className="flex items-center justify-center px-(--gutter) py-6 max-md:items-start">
        <div className="w-full max-w-[400px] rounded-card border border-border bg-white p-5 lg:p-8">{children}</div>
      </div>
    </main>
  );
}
