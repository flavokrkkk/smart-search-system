import { useEffect, useMemo, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { SearchFilters } from "@/features/filters";
import { ProductGrid } from "@/widgets/productGrid";
import type { IProduct, IProductFilters } from "@/entities/product";
import {
  addSearchHistoryItem,
  SearchApiError,
  useBasicSearchQuery,
} from "@/entities/searchHistory";
import { addNotInterestedNmId } from "@/shared/lib/session/notInterestedNmIds";

const SearchPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get("q") ?? "";

  const [filters, setFilters] = useState<Partial<IProductFilters>>({
    query,
    sortBy: "relevance",
  });

  useEffect(() => {
    setFilters((prev) => ({ ...prev, query }));
  }, [query]);

  const { data: result, error, isFetching } = useBasicSearchQuery(filters);

  useEffect(() => {
    if (!result || !filters.query?.trim()) return;
    addSearchHistoryItem(filters.query.trim(), result.totalCount);
  }, [result, filters.query]);

  const searchError = useMemo(() => {
    if (!error) return null;
    if (error instanceof SearchApiError) {
      return [error.message, error.details].filter(Boolean).join(": ");
    }
    return "Не удалось выполнить поиск";
  }, [error]);

  const handleFiltersChange = (newFilters: Partial<IProductFilters>) => {
    setFilters(newFilters);
  };

  const handleProductClick = (product: IProduct) => {
    navigate(`/product/${product.id}`, { state: { product } });
  };

  const handleMarkNotInterested = (product: IProduct) => {
    const nm =
      product.nmId ??
      (product.id.startsWith("nm-") ? Number.parseInt(product.id.slice(3), 10) : NaN);
    if (!Number.isFinite(nm)) return;
    addNotInterestedNmId(nm);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
      {searchError ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {searchError}
        </div>
      ) : null}

      {result?.correctedQuery && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
          Показаны результаты для{" "}
          <span className="font-medium text-primary">{result.correctedQuery}</span>
        </div>
      )}

      <SearchFilters
        filters={filters}
        onFiltersChange={handleFiltersChange}
        totalCount={result?.totalCount ?? 0}
      />

      <ProductGrid
        products={result?.products ?? []}
        isLoading={isFetching}
        onProductClick={handleProductClick}
        onMarkNotInterested={handleMarkNotInterested}
        animateOnHover={false}
      />
    </div>
  );
};

export default SearchPage;
