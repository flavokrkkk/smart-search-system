import { memo } from "react";
import { ProductCard, ProductCardSkeleton, type IProduct } from "@/entities/product";
import { cn } from "@/shared/lib/mergeClass";

interface ProductGridProps {
  products: IProduct[];
  isLoading?: boolean;
  skeletonCount?: number;
  onProductClick?: (product: IProduct) => void;
  onMarkNotInterested?: (product: IProduct) => void;
  className?: string;
  animateOnHover?: boolean;
}

export const ProductGrid = memo(function ProductGrid({
  products,
  isLoading = false,
  skeletonCount = 8,
  onProductClick,
  onMarkNotInterested,
  className,
  animateOnHover = true,
}: ProductGridProps) {
  if (isLoading) {
    return (
      <div
        className={cn(
          "grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4 xl:gap-6",
          className,
        )}
      >
        {Array.from({ length: skeletonCount }, (_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
          <span className="text-2xl">🔍</span>
        </div>
        <p className="text-lg font-medium text-foreground">Ничего не найдено</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Попробуйте изменить запрос или параметры фильтров
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4 xl:gap-6",
        className,
      )}
    >
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onClick={onProductClick}
          onMarkNotInterested={onMarkNotInterested}
          animateOnHover={animateOnHover}
        />
      ))}
    </div>
  );
});
