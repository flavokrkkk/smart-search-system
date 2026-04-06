import { useState, useEffect, memo } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import {
  fetchPopularProducts,
  type IProduct,
  ProductCard,
  ProductCardSkeleton,
} from "@/entities/product";
import { cn } from "@/shared/lib/mergeClass";
import { CategoryBlockTitle } from "@/widgets/categorySection/ui/CategoryTabsBar";

interface PopularProductsProps {
  onProductClick?: (product: IProduct) => void;
  className?: string;
}

export const PopularProducts = memo(function PopularProducts({
  onProductClick,
  className,
}: PopularProductsProps) {
  const [products, setProducts] = useState<IProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchPopularProducts()
      .then(setProducts)
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <section className={cn("", className)}>
      <div className="mb-5 flex items-center justify-between">
        <CategoryBlockTitle showRule={false} prominent>
          Популярная продукция
        </CategoryBlockTitle>
        <Link
          to="/catalog"
          className={cn(
            "group inline-flex items-center gap-2 text-sm font-medium text-brand-slate",
            "transition-colors duration-200 ease-out",
            "hover:text-brand-main",
            "focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-main/30 focus-visible:ring-offset-2",
          )}
        >
          Весь каталог
          <ArrowRight
            className="h-4 w-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1"
            strokeWidth={1.5}
            aria-hidden
          />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4 xl:gap-6">
        {isLoading
          ? Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)
          : products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onClick={onProductClick}
              />
            ))}
      </div>
    </section>
  );
});
