import { memo, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Input } from "@/shared/ui/input";
import { Separator } from "@/shared/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/shared/ui/sheet";
import type { IProductFilters, ProductType } from "@/entities/product";
import { cn } from "@/shared/lib/mergeClass";

interface SearchFiltersProps {
  filters: Partial<IProductFilters>;
  onFiltersChange: (filters: Partial<IProductFilters>) => void;
  totalCount: number;
  className?: string;
}

const sortOptions = [
  { value: "relevance", label: "По релевантности" },
  { value: "price_asc", label: "Сначала дешёвые" },
  { value: "price_desc", label: "Сначала дорогие" },
  { value: "offers_desc", label: "Больше предложений" },
  { value: "views", label: "По популярности" },
] as const;

const typeOptions: { value: ProductType; label: string }[] = [
  { value: "goods", label: "Товары" },
  { value: "works", label: "Работы" },
  { value: "services", label: "Услуги" },
];

export const SearchFilters = memo(function SearchFilters({
  filters,
  onFiltersChange,
  totalCount,
  className,
}: SearchFiltersProps) {
  const [priceMin, setPriceMin] = useState(filters.priceMin?.toString() ?? "");
  const [priceMax, setPriceMax] = useState(filters.priceMax?.toString() ?? "");

  const activeFiltersCount = [
    filters.type,
    filters.priceMin,
    filters.priceMax,
    filters.inStock,
  ].filter(Boolean).length;

  const handleSortChange = (value: string) => {
    onFiltersChange({ ...filters, sortBy: value as IProductFilters["sortBy"] });
  };

  const handleTypeChange = (type: ProductType | null) => {
    onFiltersChange({ ...filters, type });
  };

  const handlePriceApply = () => {
    onFiltersChange({
      ...filters,
      priceMin: priceMin ? Number(priceMin) : null,
      priceMax: priceMax ? Number(priceMax) : null,
    });
  };

  const handleClearFilters = () => {
    setPriceMin("");
    setPriceMax("");
    onFiltersChange({ query: filters.query, sortBy: "relevance" });
  };

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm text-muted-foreground">
          Найдено: <span className="font-medium text-foreground">{totalCount}</span> результатов
        </p>

        <div className="ml-auto flex items-center gap-2">
          <Select value={filters.sortBy ?? "relevance"} onValueChange={handleSortChange}>
            <SelectTrigger className="h-9 w-[200px] rounded-xl border-border/60 text-sm">
              <SelectValue placeholder="Сортировка" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              {sortOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} className="rounded-lg">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 rounded-xl border-border/60">
                <SlidersHorizontal className="h-4 w-4" />
                Фильтры
                {activeFiltersCount > 0 && (
                  <Badge className="ml-1 h-5 w-5 rounded-full p-0 text-xs">{activeFiltersCount}</Badge>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent className="w-80">
              <SheetHeader>
                <SheetTitle className="text-lg">Фильтры</SheetTitle>
              </SheetHeader>

              <div className="mt-6 flex flex-col gap-5">
                <div>
                  <p className="mb-2 text-sm font-medium">Тип</p>
                  <div className="flex flex-wrap gap-2">
                    {typeOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleTypeChange(filters.type === opt.value ? null : opt.value)}
                        className={cn(
                          "rounded-xl px-3 py-1.5 text-sm transition-all duration-200",
                          "border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          filters.type === opt.value
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border/60 text-muted-foreground hover:border-border hover:text-foreground"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Separator />

                <div>
                  <p className="mb-2 text-sm font-medium">Цена, ₽</p>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      placeholder="от"
                      value={priceMin}
                      onChange={(e) => setPriceMin(e.target.value)}
                      className="h-9 rounded-xl text-sm"
                    />
                    <span className="text-muted-foreground">—</span>
                    <Input
                      type="number"
                      placeholder="до"
                      value={priceMax}
                      onChange={(e) => setPriceMax(e.target.value)}
                      className="h-9 rounded-xl text-sm"
                    />
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handlePriceApply}
                    className="mt-2 w-full rounded-xl"
                  >
                    Применить
                  </Button>
                </div>

                <Separator />

                <div>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={filters.inStock ?? false}
                      onChange={(e) => onFiltersChange({ ...filters, inStock: e.target.checked || null })}
                      className="h-4 w-4 rounded accent-primary"
                    />
                    <span className="text-sm">Только в наличии</span>
                  </label>
                </div>

                {activeFiltersCount > 0 && (
                  <>
                    <Separator />
                    <Button variant="ghost" size="sm" onClick={handleClearFilters} className="gap-2 text-destructive">
                      <X className="h-4 w-4" />
                      Сбросить все фильтры
                    </Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {filters.type && (
            <Badge variant="secondary" className="gap-1 rounded-lg pr-1">
              {typeOptions.find((t) => t.value === filters.type)?.label}
              <button
                type="button"
                onClick={() => handleTypeChange(null)}
                className="ml-1 rounded p-0.5 hover:bg-muted"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {(filters.priceMin || filters.priceMax) && (
            <Badge variant="secondary" className="gap-1 rounded-lg pr-1">
              {filters.priceMin ? `от ${filters.priceMin} ₽` : ""}
              {filters.priceMin && filters.priceMax ? " — " : ""}
              {filters.priceMax ? `до ${filters.priceMax} ₽` : ""}
              <button
                type="button"
                onClick={() => {
                  setPriceMin("");
                  setPriceMax("");
                  onFiltersChange({ ...filters, priceMin: null, priceMax: null });
                }}
                className="ml-1 rounded p-0.5 hover:bg-muted"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {filters.inStock && (
            <Badge variant="secondary" className="gap-1 rounded-lg pr-1">
              В наличии
              <button
                type="button"
                onClick={() => onFiltersChange({ ...filters, inStock: null })}
                className="ml-1 rounded p-0.5 hover:bg-muted"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
        </div>
      )}
    </div>
  );
});
