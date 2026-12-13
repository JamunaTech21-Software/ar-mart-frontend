import Link from "next/link";
import { cacheLife } from "next/cache";
import type { ReactNode } from "react";
import { MapPin, MessageCircle, Phone, Play } from "lucide-react";
import { en } from "@/i18n/en";
import { footerColumns, footerPayments, storeInfo } from "@/config/store";
import { Logo } from "./Logo";

/**
 * StoreFooter — PDF 30.
 * Forest-green footer: logo chip, brand line, social circles; Info / Shop / Help / Contact
 * columns; divider; copyright and payment-method chips.
 * Desktop (≥1024): five columns. Tablet: brand on top, four columns. Phone: brand, then 2×2.
 */
const f = en.shell.footer;

/** Copyright year, cached so the footer can still be prerendered (cacheComponents). */
async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function StoreFooter() {
  const year = await currentYear();

  return (
    <footer className="bg-forest text-footer-text">
      <div className="page-container pt-12">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-[1fr_1fr_1fr_1.35fr] lg:grid-cols-[1.33fr_1fr_1fr_1fr_1fr] lg:gap-x-0">
          {/* brand */}
          <div className="col-span-2 md:col-span-4 lg:col-span-1 lg:pr-8">
            <Logo variant="footer" />
            <p className="mt-4.5 max-w-60 text-16 leading-[1.4]">{f.brandLine}</p>
            <ul className="mt-5 flex items-center gap-2">
              <Social href={storeInfo.social.facebook} label={f.social.facebook}>
                <span className="font-display text-14 leading-none">f</span>
              </Social>
              <Social href={storeInfo.social.linkedin} label={f.social.linkedin}>
                <span className="font-display text-14 leading-none">in</span>
              </Social>
              <Social href={storeInfo.social.youtube} label={f.social.youtube}>
                <Play size={15} fill="currentColor" strokeWidth={0} aria-hidden="true" />
              </Social>
              <Social href={storeInfo.social.whatsapp} label={f.social.whatsapp}>
                <MessageCircle size={16} strokeWidth={1.75} aria-hidden="true" />
              </Social>
            </ul>
          </div>

          {/* link columns */}
          {footerColumns.map((col) => (
            <div key={col.title}>
              <h2 className="mb-3.5 font-sans text-18 leading-6 font-bold text-white">{col.title}</h2>
              <ul className="flex flex-col gap-2">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className="text-16 leading-6 hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* contact */}
          <div>
            <h2 className="mb-3.5 font-sans text-18 leading-6 font-bold text-white">{f.contactTitle}</h2>
            <ul className="flex flex-col gap-2 text-16 leading-6">
              <li className="flex items-start gap-2">
                <MapPin size={16} strokeWidth={1.75} aria-hidden="true" className="mt-1 shrink-0" />
                <address className="not-italic">{f.address}</address>
              </li>
              <li>
                <a href={storeInfo.hotlineHref} className="flex items-center gap-2 hover:text-white">
                  <Phone size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
                  {storeInfo.hotline}
                </a>
              </li>
              <li>
                <a href={`mailto:${storeInfo.email}`} className="[overflow-wrap:anywhere] hover:text-white">
                  {storeInfo.email}
                </a>
              </li>
            </ul>
          </div>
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
