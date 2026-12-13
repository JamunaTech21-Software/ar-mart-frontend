import Link from "next/link";
import { cacheLife } from "next/cache";
import type { ReactNode } from "react";
import { Camera, MapPin, MessageCircle, Music2, Phone, Play } from "lucide-react";
import { en } from "@/i18n/en";
import { footerPayments } from "@/config/store";
import type { StoreInfo } from "@/lib/api/shell-types";
import { telHref } from "@/lib/data/shell";
import { Logo } from "./Logo";

/**
 * StoreFooter — PDF 30.
 * Forest-green footer: logo chip, brand line, social circles; link columns and Contact
 * (all from GET /store-info); divider; copyright and payment-method chips.
 * Desktop (≥1024): five columns. Tablet: brand on top, four columns. Phone: brand, then 2×2.
 * When store info is unavailable, only the logo, copyright and payment chips render.
 */
const f = en.shell.footer;

/** Copyright year, cached so the footer can still be prerendered (cacheComponents). */
async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function StoreFooter({ storeInfo }: { storeInfo: StoreInfo | null }) {
  const year = await currentYear();
  const columns = storeInfo?.footerColumns ?? [];

  return (
    <footer className="bg-forest text-footer-text">
      <div className="page-container pt-12">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-[1fr_1fr_1fr_1.35fr] lg:grid-cols-[1.33fr_1fr_1fr_1fr_1fr] lg:gap-x-0">
          {/* brand */}
          <div className="col-span-2 md:col-span-4 lg:col-span-1 lg:pr-8">
            <Logo variant="footer" />
            {storeInfo?.taglineEn ? <p className="mt-4.5 max-w-60 text-16 leading-[1.4]">{storeInfo.taglineEn}</p> : null}
            {storeInfo && storeInfo.socialLinks.length > 0 ? (
              <ul className="mt-5 flex flex-wrap items-center gap-2">
                {storeInfo.socialLinks.map((l) => (
                  <Social key={`${l.platform}-${l.url}`} href={l.url} label={f.social[l.platform] ?? l.platform}>
                    <SocialGlyph platform={l.platform} />
                  </Social>
                ))}
              </ul>
            ) : null}
          </div>

          {/* link columns */}
          {columns.map((col) => (
            <div key={col.titleEn}>
              <h2 className="mb-3.5 font-sans text-18 leading-6 font-bold text-white">{col.titleEn}</h2>
              <ul className="flex flex-col gap-2">
                {col.links.map((l) => (
                  <li key={`${l.href}-${l.labelEn}`}>
                    <FooterLink href={l.href}>{l.labelEn}</FooterLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* contact */}
          {storeInfo ? (
            <div>
              <h2 className="mb-3.5 font-sans text-18 leading-6 font-bold text-white">{f.contactTitle}</h2>
              <ul className="flex flex-col gap-2 text-16 leading-6">
                {storeInfo.addressEn ? (
                  <li className="flex items-start gap-2">
                    <MapPin size={16} strokeWidth={1.75} aria-hidden="true" className="mt-1 shrink-0" />
                    <address className="not-italic">{storeInfo.addressEn}</address>
                  </li>
                ) : null}
                {storeInfo.hotline ? (
                  <li>
                    <a href={telHref(storeInfo.hotline)} className="flex items-center gap-2 hover:text-white">
                      <Phone size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
                      {storeInfo.hotline}
                    </a>
                  </li>
                ) : null}
                {storeInfo.email ? (
                  <li>
                    <a href={`mailto:${storeInfo.email}`} className="[overflow-wrap:anywhere] hover:text-white">
                      {storeInfo.email}
                    </a>
                  </li>
                ) : null}
              </ul>
            </div>
          ) : null}
        </div>

        {/* bottom row */}
        <div className="mt-9 flex flex-col gap-4 border-t border-footer-divider py-4.5 md:flex-row md:items-center md:justify-between">
          <p className="text-14">{f.copyright(year)}</p>
          <ul aria-label={f.paymentMethods} className="flex flex-wrap gap-2">
            {footerPayments.map((p) => (
              <li
                key={p}
                className="inline-flex h-[26px] items-center rounded-badge bg-white px-2.5 font-display text-13 font-bold text-ink"
              >
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

/** Site paths use <Link>; absolute URLs open in a new tab. */
function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  const cls = "text-16 leading-6 hover:text-white";
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={cls} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

/** Glyphs as drawn in PDF 30 ("f", "in", play, chat); other platforms use the nearest generic icon. */
function SocialGlyph({ platform }: { platform: string }) {
  switch (platform) {
    case "facebook":
      return <span className="font-display text-14 leading-none">f</span>;
    case "linkedin":
      return <span className="font-display text-14 leading-none">in</span>;
    case "youtube":
      return <Play size={15} fill="currentColor" strokeWidth={0} aria-hidden="true" />;
    case "whatsapp":
      return <MessageCircle size={16} strokeWidth={1.75} aria-hidden="true" />;
    case "instagram":
      return <Camera size={16} strokeWidth={1.75} aria-hidden="true" />;
    case "tiktok":
      return <Music2 size={16} strokeWidth={1.75} aria-hidden="true" />;
    default:
      return <span className="font-display text-12 leading-none uppercase">{platform.slice(0, 2)}</span>;
  }
}

function Social({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        className="inline-flex size-9 items-center justify-center rounded-pill bg-footer-divider text-footer-text transition-colors hover:bg-primary hover:text-white"
      >
        {children}
      </a>
    </li>
  );
}
