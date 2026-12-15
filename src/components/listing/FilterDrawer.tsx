"use client";

import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Button, IconButton } from "@/components/ui";
import { en } from "@/i18n/en";
import type { ProductFacets } from "@/lib/api/listing-types";
import { activeFilters } from "./ActiveFilters";
import { FilterPanel } from "./FilterPanel";
import { useListing } from "./ListingProvider";

const t = en.listing;

/**
 * Phones and tablets: the sidebar's filters in a panel that slides in from the left (plan.md §4.2).
 * A native modal dialog, so focus stays inside and Escape closes it. Changes apply at once.
 */
export function FilterDrawer({
  facets,
  total,
  hideOnOffer,
}: {
  facets: ProductFacets;
  total: number;
  hideOnOffer?: boolean;
}) {
  const { filters, pending } = useListing();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    // The sidebar takes over on wide screens.
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => dialog?.close();
    wide.addEventListener("change", onWide);
    return () => {
      document.body.style.overflow = "";
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <>
      <Button
        variant="outline"
        className="shrink-0 max-md:flex-1 lg:hidden"
        aria-haspopup="dialog"
        iconStart={<SlidersHorizontal size={18} strokeWidth={2} aria-hidden="true" />}
        onClick={() => setOpen(true)}
      >
        {t.filtersCount(activeFilters(filters, facets).length)}
      </Button>
      {open ? (
        <dialog
          ref={dialogRef}
          aria-label={t.filters}
          onClose={() => setOpen(false)}
          // A click on the dialog element itself is a click on the backdrop.
          onClick={(e) => {
            if (e.target === e.currentTarget) e.currentTarget.close();
          }}
          className="m-0 h-dvh max-h-none w-[min(340px,88vw)] max-w-none -translate-x-full bg-cream text-ink transition-transform duration-200 backdrop:bg-overlay open:translate-x-0 motion-reduce:transition-none starting:open:-translate-x-full"
        >
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-border bg-white py-2.5 pr-2.5 pl-[15px]">
              <p className="font-display text-18 font-bold">{t.filters}</p>
              <IconButton
                label={t.closeFilters}
                icon={<X size={20} strokeWidth={2} aria-hidden="true" />}
                onClick={() => dialogRef.current?.close()}
              />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-[15px]">
              <FilterPanel facets={facets} hideOnOffer={hideOnOffer} />
            </div>
            <div className="border-t border-border bg-white p-[15px]">
              <Button fullWidth aria-busy={pending} onClick={() => dialogRef.current?.close()}>
                {t.showProducts(total)}
              </Button>
            </div>
          </div>
        </dialog>
      ) : null}
    </>
  );
}
