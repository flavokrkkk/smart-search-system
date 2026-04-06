import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { SearchBar } from "@/features/search";
import { PopularProducts } from "@/widgets/popularProducts";
import { CategorySection } from "@/widgets/categorySection";
import type { IProduct } from "@/entities/product";
import { cn } from "@/shared/lib/mergeClass";

const POPULAR_TAGS = [
  "МФУ",
  "Бумага А4",
  "Мониторы",
  "Кресла офисные",
  "Моющие средства",
] as const;

const DashboardPage = () => {
  const navigate = useNavigate();
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const handleSearch = (query: string) => {
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  const handlePopularTag = (tag: string) => {
    setActiveTag(tag);
    handleSearch(tag);
  };

  const handleProductClick = (product: IProduct) => {
    navigate(`/product/${product.id}`);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-6">
      <section className="flex flex-col items-center gap-6 py-8 md:py-14">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl lg:text-5xl">
            Портал поставщиков
          </h1>
          <p className="mt-3 text-base text-muted-foreground md:text-lg">
            Умный поиск товаров, работ и услуг для государственных закупок
          </p>
        </div>

        <div className="w-full max-w-2xl">
          <SearchBar onSearch={handleSearch} size="large" autoFocus />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2.5 text-sm">
          <span className="shrink-0 text-brand-slate dark:text-muted-foreground">
            Популярные:
          </span>
          {POPULAR_TAGS.map((tag) => {
            const isActive = activeTag === tag;
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={isActive}
                onClick={() => handlePopularTag(tag)}
                className={cn(
                  "rounded-full border cursor-pointer px-5 py-2.5 text-sm font-medium transition-[background-color,border-color,color,box-shadow] duration-200 ease-out",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-main/35 focus-visible:ring-offset-2",
                  isActive
                    ? "border-brand-main bg-brand-main text-white shadow-sm"
                    : "border-brand-line bg-white text-brand-slate hover:border-brand-main/40 hover:bg-brand-pale dark:border-brand-line/70 dark:bg-card dark:text-muted-foreground dark:hover:border-brand-main/45 dark:hover:bg-muted",
                )}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </section>

      <CategorySection />

      <PopularProducts onProductClick={handleProductClick} />
    </div>
  );
};

export default DashboardPage;
