import Image from "next/image";
import type { ReactNode } from "react";
import { MapPin, Tag, Undo2 } from "lucide-react";
import { en } from "@/i18n/en";
import logoFull from "../../../public/brand/logo-full.jpg";

const t = en.auth;

const BENEFITS = [
  { Icon: MapPin, text: t.benefits.tracking },
  { Icon: Undo2, text: t.benefits.reorder },
  { Icon: Tag, text: t.benefits.discounts },
];

/**
 * Card of the sign-in pages (PDF 08): green welcome panel on the left, the form on the right.
 * Phones show the form only, so it starts at the top of the screen.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="md:bg-white">
      <div className="page-container py-5 md:pt-10 md:pb-[88px]">
        <div className="mx-auto grid max-w-[980px] overflow-hidden rounded-card border border-border bg-white md:min-h-[565px] md:grid-cols-2 lg:grid-cols-[520fr_460fr]">
          <div className="relative flex flex-col overflow-hidden bg-green-50 p-7 max-md:hidden lg:p-10">
            <span
              aria-hidden="true"
              className="absolute -top-[120px] left-[179px] size-[420px] rounded-pill border-26 border-lime/40"
            />
            <span
              aria-hidden="true"
              className="absolute -bottom-[105px] -left-[59px] h-[224px] w-[358px] rounded-[50%] border-t-20 border-orange/60"
            />
            {/* The logo file has a white background; multiply lets the green show through. */}
            <Image src={logoFull} alt={en.site.name} width={150} height={150} className="relative mix-blend-multiply" />
            <p className="relative mt-[18px] font-display text-24 font-bold text-ink lg:text-28">{t.welcomeTitle}</p>
            <p className="relative mt-2 text-15 text-muted">{t.welcomeText}</p>
            <ul className="relative mt-auto flex flex-col gap-3 pt-8">
              {BENEFITS.map(({ Icon, text }) => (
                <li key={text} className="flex items-center gap-2.5 text-15 leading-[22px] text-ink">
                  <Icon size={18} strokeWidth={2} aria-hidden="true" className="shrink-0" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0 px-4 py-5 md:p-7 lg:p-10">{children}</div>
        </div>
      </div>
    </div>
  );
}
