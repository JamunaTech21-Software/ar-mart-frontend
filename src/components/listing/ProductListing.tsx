import { notFound } from "next/navigation";
import { ProductCard } from "@/components/catalog/ProductCard";
import { Alert, ButtonLink, Pagination } from "@/components/ui";
import { en } from "@/i18n/en";
import { getCategory, getProducts } from "@/lib/data/listing";
import { listingHref, LISTING_PAGE_SIZE, parseFilters, type ListingScope, type SearchParams } from "@/lib/listing";
import { ActiveFilters } from "./ActiveFilters";
import { ComboPromo } from "./ComboPromo";
import { FilterDrawer } from "./FilterDrawer";
import { FilterPanel } from "./FilterPanel";
import { ListingProvider } from "./ListingProvider";
import { ClearFiltersButton, ListingResults } from "./ListingResults";
import { SortSelect } from "./SortSelect";

const t = en.listing;

/** Sidebar (260px) and the product column. Below 1024px the filters move into a drawer. */
const columns = "lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-6";
/** 2 / 3 / 3 columns; the sidebar takes the place of the fourth column on desktop. */
const grid = "grid grid-cols-2 gap-grid-gap-mobile md:grid-cols-3 md:gap-4 xl:gap-grid-gap";

type ProductListingProps = {
  /** Page path without the query string. */
  basePath: string;
  searchParams: Promise<SearchParams>;
  scope?: ListingScope;
  /** Page heading; a search shows its words instead. */
  title: string;
};

/** Filters, heading, sorting, products and pagination of PDF 02, for the filters in the URL. */
export async function ProductListing({ basePath, searchParams, scope = {}, title }: ProductListingProps) {
  const parsed = parseFilters(await searchParams);
  // What the route fixes is not a filter the visitor can remove.
  const filters = {
    ...parsed,
    category: scope.category ? "" : parsed.category,
    onOffer: scope.onOffer ? false : parsed.onOffer,
  };
  const [result, picked] = await Promise.all([
    getProducts(filters, scope),
    filters.category ? getCategory(filters.category) : null,
  ]);

  if (result.status === "not-found") notFound();
  if (result.status === "error") return <Alert tone="error">{en.errors.network}</Alert>;

  const { products, meta } = result;
  const { facets, total, totalPages } = meta;
  const categoryName = picked?.status === "ok" ? picked.category.nameEn : undefined;
  const heading = filters.q ? t.searchTitle(filters.q) : title;
  const from = (filters.page - 1) * LISTING_PAGE_SIZE + 1;

  return (
    <ListingProvider basePath={basePath} filters={filters}>
      <div className={columns}>
        <div className="flex flex-col gap-[17px] max-lg:hidden">
          <FilterPanel facets={facets} hideOnOffer={scope.onOffer} />
          <ComboPromo />
        </div>

        <div className="min-w-0">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-5">
            <div className="min-w-0">
              <h1 className="text-22 font-bold break-words text-ink md:text-28">{heading}</h1>
              <p className="text-14 text-muted" role="status">
                {products.length > 0 ? t.summary(total, from, from + products.length - 1) : t.none}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <FilterDrawer facets={facets} total={total} hideOnOffer={scope.onOffer} />
              <SortSelect />
            </div>
          </div>

          <ActiveFilters facets={facets} categoryName={categoryName} />

          <ListingResults>
            {products.length > 0 ? (
              <ul className={grid}>
                {products.map((product, i) => (
                  <li key={product.id}>
                    <ProductCard product={product} preload={i < 2} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center gap-4 rounded-card border border-border bg-white px-5 py-12 text-center">
                <p className="text-16 text-ink">
                  {total > 0 ? t.pastEnd : filters.q ? t.emptySearch(filters.q) : t.empty}
                </p>
                {total > 0 ? (
                  <ButtonLink href={listingHref(basePath, { ...filters, page: 1 })} variant="outline" size="sm">
                    {t.firstPage}
                  </ButtonLink>
                ) : (
                  <ClearFiltersButton />
                )}
              </div>
            )}
            {products.length > 0 ? (
              <Pagination
                className="mt-7"
                page={filters.page}
                totalPages={totalPages}
                hrefFor={(page) => listingHref(basePath, { ...filters, page })}
              />
            ) : null}
          </ListingResults>
        </div>
      </div>
    </ListingProvider>
  );
}

/** Same layout with empty boxes, shown while the first list loads. */
export function ProductListingSkeleton({ title }: { title: string }) {
  return (
    <div className={columns} aria-busy="true">
      <div className="flex flex-col gap-[17px] max-lg:hidden">
        {["h-[200px]", "h-[137px]", "h-[151px]", "h-[168px]"].map((height) => (
          <div key={height} className={`${height} rounded-card border border-border bg-white`} />
        ))}
      </div>
      <div>
        <p className="text-22 font-bold text-ink font-display md:text-28">{title}</p>
        <p className="text-14 text-muted">&nbsp;</p>
        <div className="mt-[18px]">
          <div className={grid}>
            {Array.from({ length: LISTING_PAGE_SIZE }, (_, i) => (
              <div key={i} className="aspect-[3/5] rounded-card border border-border bg-white" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
