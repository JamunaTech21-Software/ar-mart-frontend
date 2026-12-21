"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Menu } from "lucide-react";
import { cn } from "@/lib/cn";
import { en } from "@/i18n/en";
import { CategoryTile } from "@/components/catalog/CategoryTile";
import { toCategoryTile } from "@/lib/category";
import type { Category } from "@/lib/api/shell-types";
import { WithPathname } from "./WithPathname";

/**
 * "All categories" trigger (PDF 29) and its panel.
 *
 * PDF 28 says the CategoryTile is used "for the home categories row and the mega menu",
 * so the open panel is a grid of tiles (top-level categories from GET /categories, in
 * menu order) spanning the content width under the nav. The open state itself is not
 * drawn in the PDF; raised in Jira for a design check.
 */
export function MegaMenu({ categories }: { categories: Category[] }) {
  return <WithPathname>{(pathname) => <MegaMenuView pathname={pathname} categories={categories} />}</WithPathname>;
}

function MegaMenuView({ categories, pathname }: { categories: Category[]; pathname: string }) {
  // Remember the page the menu was opened on: navigating elsewhere closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (next: boolean | ((o: boolean) => boolean)) => {
    const value = typeof next === "function" ? next(open) : next;
    setOpenOn(value ? pathname : null);
  };
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Close on outside click and Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpenOn(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenOn(null);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="flex shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex w-mega-trigger items-center gap-3 bg-primary px-5 text-16 font-semibold text-white",
          "focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white",
        )}
      >
        <Menu size={20} strokeWidth={2} aria-hidden="true" />
        <span className="flex-1 text-left">{en.shell.allCategories}</span>
        <ChevronDown
          size={18}
          strokeWidth={2}
          aria-hidden="true"
          className={cn("transition-transform", open && "rotate-180")}
        />
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="absolute inset-x-(--gutter) top-full z-50 max-h-[calc(100dvh-160px)] overflow-y-auto rounded-b-card border border-t-0 border-border bg-cream p-5 shadow-card"
      >
        <nav aria-label={en.shell.megaMenu}>
          <ul className="grid grid-cols-5 gap-tile-gap xl:grid-cols-6">
            {categories.map((c) => (
              <li key={c.id}>
                <CategoryTile {...toCategoryTile(c)} />
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}

