"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useRef, useState, useTransition, type FormEvent } from "react";
import { ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { en } from "@/i18n/en";
import { routes } from "@/config/store";
import { listingHref, NO_FILTERS, parseFilters } from "@/lib/listing";

export type SearchCategoryOption = { label: string; value: string };

type SearchBarProps = {
  variant?: "desktop" | "mobile";
  categories?: readonly SearchCategoryOption[];
  className?: string;
};

type SearchValues = { q: string; category: string };
const EMPTY: SearchValues = { q: "", category: "" };

/**
 * Header search (PDF 29 desktop, PDF 10 mobile).
 * Opens /search?q=…&category=… and keeps showing both there (AM-76). It is a real GET form, so it also
 * works before or without JavaScript.
 * Category options come from GET /categories (passed in by the header).
 * Desktop: 48px pill, 2px primary border, category dropdown, "Search" button.
 * Mobile: 44px pill with an icon-only button.
 */
export function SearchBar(props: SearchBarProps) {
  return (
    // The URL is not known while a page is prerendered, so the empty form stands in for it.
    <Suspense fallback={<SearchForm {...props} current={EMPTY} />}>
      <SearchFormFromUrl {...props} />
    </Suspense>
  );
}

function SearchFormFromUrl(props: SearchBarProps) {
  const onSearchPage = usePathname() === routes.search;
  const params = useSearchParams();
  const { q, category } = onSearchPage ? parseFilters(Object.fromEntries(params)) : EMPTY;
  return <SearchForm {...props} current={{ q, category }} />;
}

function SearchForm({
  variant = "desktop",
  categories = [],
  className,
  current,
}: SearchBarProps & { current: SearchValues }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState(current);
  // Follow the URL: a new search, Back, a removed category chip, or leaving the search page.
  const [synced, setSynced] = useState(current);
  if (synced.q !== current.q || synced.category !== current.category) {
    setSynced(current);
    setValues(current);
  }

  const desktop = variant === "desktop";
  // Phones have no dropdown, so a search there always covers the whole shop.
  const category = desktop && categories.some((c) => c.value === values.category) ? values.category : "";

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Closes the on-screen keyboard so the results are visible.
    if (!desktop) inputRef.current?.blur();
    startTransition(() => {
      router.push(listingHref(routes.search, { ...NO_FILTERS, q: values.q.trim(), category }));
    });
  }

  const inputId = `site-search-${variant}`;

  return (
    <form
      action={routes.search}
      method="get"
      onSubmit={submit}
      aria-busy={pending}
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
            value={category}
            onChange={(e) => setValues({ ...values, category: e.target.value })}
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
        ref={inputRef}
        id={inputId}
        type="search"
        name="q"
        value={values.q}
        onChange={(e) => setValues({ ...values, q: e.target.value })}
        maxLength={100}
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
