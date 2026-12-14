import { ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { en } from "@/i18n/en";
import { routes } from "@/config/store";

export type SearchCategoryOption = { label: string; value: string };

/**
 * Header search (PDF 29 desktop, PDF 10 mobile).
 * A plain GET form to /search?q=&category= so it works without JavaScript.
 * Category options come from GET /categories (passed in by the header).
 * Desktop: 48px pill, 2px primary border, category dropdown, "Search" button.
 * Mobile: 44px pill with an icon-only button.
 */
export function SearchBar({
  variant = "desktop",
  categories = [],
  className,
}: {
  variant?: "desktop" | "mobile";
  categories?: readonly SearchCategoryOption[];
  className?: string;
}) {
  const desktop = variant === "desktop";
  const inputId = `site-search-${variant}`;

  return (
    <form
      action={routes.search}
      method="get"
      role="search"
      className={cn(
        "flex w-full overflow-hidden rounded-pill border-2 border-primary bg-white",
        desktop ? "h-search" : "h-search-mobile",
        className,
      )}
    >
      {desktop ? (
        <div className="relative flex shrink-0 items-center border-r border-border-strong bg-green-50">
          <label htmlFor="site-search-category" className="sr-only">
            {en.shell.searchCategoryLabel}
          </label>
          <select
            id="site-search-category"
            name="category"
            defaultValue=""
            className="h-full min-w-[118px] cursor-pointer appearance-none bg-transparent pr-8 pl-5 text-15 font-semibold text-ink outline-none focus-visible:underline"
          >
            <option value="">{en.shell.allCategories}</option>
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={16}
            strokeWidth={2.5}
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 text-ink"
          />
        </div>
      ) : null}

      <label htmlFor={inputId} className="sr-only">
        {en.shell.searchLabel}
      </label>
      <input
        id={inputId}
        type="search"
        name="q"
        autoComplete="off"
        placeholder={desktop ? en.shell.searchPlaceholder : en.shell.searchPlaceholderMobile}
        className={cn(
          "min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-subtle",
          desktop ? "px-5 text-16" : "px-5 text-15",
        )}
      />

      <button
        type="submit"
        aria-label={desktop ? undefined : en.shell.searchButton}
        className={cn(
          "inline-flex shrink-0 items-center justify-center gap-2 bg-primary font-semibold text-white hover:brightness-95",
          "focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white",
          desktop ? "w-[100px] text-16" : "w-11",
        )}
      >
        <Search size={desktop ? 16 : 18} strokeWidth={2.25} aria-hidden="true" />
        {desktop ? en.shell.searchButton : null}
      </button>
    </form>
  );
}
