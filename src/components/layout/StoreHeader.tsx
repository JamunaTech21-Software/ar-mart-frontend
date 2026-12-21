import Link from "next/link";
import type { ReactNode } from "react";
import { MapPin, Menu, MessageCircle, Phone, ShieldCheck, Truck, User, Zap } from "lucide-react";
import { CartLink } from "@/components/cart/CartLink";
import { en } from "@/i18n/en";
import { headerNavLeading, routes } from "@/config/store";
import type { Category, StoreInfo } from "@/lib/api/shell-types";
import { menuCategories, telHref } from "@/lib/data/shell";
import { AccountLink } from "./AccountLink";
import { HeaderCircle } from "./HeaderCircle";
import { Logo } from "./Logo";
import { SearchBar } from "./SearchBar";
import { CategoryNavLinks } from "./CategoryNavLinks";
import { MegaMenu } from "./MegaMenu";
import { WishlistLink } from "./WishlistLink";

/**
 * StoreHeader — PDF 29 (desktop, ≥1024px) and PDF 10 (mobile / tablet).
 *
 * Desktop: 36px green top bar → 84px logo + search + account / wishlist / cart
 *          → 52px category nav with the "All categories" trigger and "Flash sale".
 * Mobile:  36px announcement bar → 62px menu / centred logo / cart → search row.
 *
 * Categories and store info come from the API (AM-33); either may be null when the
 * API is unreachable, and the header then renders without those parts.
 */
export type StoreHeaderProps = {
  categories: Category[] | null;
  storeInfo: StoreInfo | null;
};

const s = en.shell;

export function StoreHeader({ categories, storeInfo }: StoreHeaderProps) {
  const menu = menuCategories(categories);
  const navItems = [
    ...headerNavLeading,
    ...menu.map((c) => ({ label: c.nameEn, href: routes.category(c.slug) })),
  ];
  const searchOptions = (categories ?? []).map((c) => ({ label: c.nameEn, value: c.slug }));

  return (
    <header className="bg-white">
      <TopBar storeInfo={storeInfo} />

      {/* ---------- desktop ---------- */}
      <div className="hidden lg:block">
        <div className="page-container flex h-header items-center gap-5 xl:gap-7">
          <Logo priority />
          <SearchBar className="flex-1" categories={searchOptions} />
          <div className="flex shrink-0 items-center gap-4.5">
            <AccountLink
              icon={
                <HeaderCircle>
                  <User size={20} strokeWidth={1.75} aria-hidden="true" />
                </HeaderCircle>
              }
            />
            <AdminLoginLink />
            <WishlistLink />
            <CartLink variant="desktop" />
          </div>
        </div>

        <nav aria-label={s.mainNav} className="border-y border-border">
          <div className="page-container relative flex h-nav items-stretch gap-3 xl:gap-5">
            <MegaMenu categories={categories ?? []} />
            <CategoryNavLinks items={navItems} />
            <Link
              href={routes.flashSale}
              className="ml-auto flex shrink-0 items-center gap-2 pl-2 text-16 xl:px-4 font-semibold whitespace-nowrap text-rust hover:brightness-90"
            >
              <Zap size={18} strokeWidth={2} aria-hidden="true" />
              {s.flashSale}
            </Link>
          </div>
        </nav>
      </div>

      {/* ---------- mobile & tablet ---------- */}
      <div className="lg:hidden">
        <div className="page-container grid h-header-mobile grid-cols-[40px_1fr_40px] items-center border-b border-border">
          {/* Drawer is not designed yet (raised in Jira). */}
          <button
            type="button"
            aria-label={s.openMenu}
            aria-expanded="false"
            className="inline-flex size-10 items-center justify-center rounded-md border border-border-strong text-ink"
          >
            <Menu size={20} strokeWidth={2} aria-hidden="true" />
          </button>
          <Logo variant="mobile" className="justify-self-center" priority />
          <CartLink variant="mobile" />
        </div>
        <div className="page-container py-3">
          <SearchBar variant="mobile" categories={searchOptions} />
        </div>
      </div>
    </header>
  );
}

/** Not in the PDF: asked for, in the style of the account link beside it. Phones have it on the login page only. */
function AdminLoginLink() {
  return (
    <Link href={routes.adminLogin} title={s.adminLogin} className="group flex items-center gap-2.5">
      <HeaderCircle>
        <ShieldCheck size={20} strokeWidth={1.75} aria-hidden="true" />
      </HeaderCircle>
      <span className="hidden flex-col leading-tight whitespace-nowrap xl:flex">
        <span className="text-13 text-muted">{s.staff}</span>
        <span className="text-16 font-bold text-ink group-hover:text-primary">{s.adminLogin}</span>
      </span>
      <span className="sr-only xl:hidden">{s.adminLogin}</span>
    </Link>
  );
}

function TopBar({ storeInfo }: { storeInfo: StoreInfo | null }) {
  const announcement = storeInfo?.announcement?.textEn;
  return (
    <div className="bg-green-800 text-13 text-white">
      {/* mobile: one centred line (PDF 10); hidden when the announcement is switched off */}
      {announcement ? (
        <p className="page-container flex h-topbar items-center justify-center lg:hidden">
          <span className="truncate">{announcement}</span>
        </p>
      ) : null}
      {/* desktop: announcement left, links right (PDF 29) */}
      <div className="page-container hidden h-topbar items-center justify-between gap-6 lg:flex">
        <p className="flex min-w-0 items-center gap-2">
          {announcement ? (
            <>
              <Truck size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
              <span className="truncate">{announcement}</span>
            </>
          ) : null}
        </p>
        <ul className="flex shrink-0 items-center gap-7">
          <TopLink href={routes.trackOrder} icon={<MapPin size={15} strokeWidth={1.75} aria-hidden="true" />}>
            {s.trackOrder}
          </TopLink>
          {storeInfo?.hotline ? (
            <TopLink href={telHref(storeInfo.hotline)} icon={<Phone size={15} strokeWidth={1.75} aria-hidden="true" />}>
              {s.hotline(storeInfo.hotline)}
            </TopLink>
          ) : null}
          {storeInfo?.whatsappUrl ? (
            <TopLink
              href={storeInfo.whatsappUrl}
              external
              icon={<MessageCircle size={15} strokeWidth={1.75} aria-hidden="true" />}
            >
              {s.whatsapp}
            </TopLink>
          ) : null}
        </ul>
      </div>
    </div>
  );
}

function TopLink({ href, icon, external, children }: { href: string; icon: ReactNode; external?: boolean; children: ReactNode }) {
  const cls = "flex items-center gap-2 whitespace-nowrap hover:text-lime";
  return (
    <li>
      {external || !href.startsWith("/") ? (
        <a href={href} className={cls} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {icon}
          {children}
        </a>
      ) : (
        <Link href={href} className={cls}>
          {icon}
          {children}
        </Link>
      )}
    </li>
  );
}
