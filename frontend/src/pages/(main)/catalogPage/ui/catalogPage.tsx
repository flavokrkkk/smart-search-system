import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { ChevronRight, ArrowLeft } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Tabs, TabsContent } from "@/shared/ui/tabs";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  fetchCategoryTree,
  type ICategoryTree,
  type ICategory,
  CategoryCard,
} from "@/entities/category";
import {
  CategoryTabsBar,
  CategoryBlockTitle,
  CategoryGroupTitle,
  type CategoryTabValue,
} from "@/widgets/categorySection";
import {
  fetchProducts,
  type IProduct,
  ProductCard,
  ProductCardSkeleton,
} from "@/entities/product";

const CatalogPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const categoryParam = searchParams.get("category");

  const [tree, setTree] = useState<ICategoryTree | null>(null);
  const [isLoadingTree, setIsLoadingTree] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<ICategory | null>(
    null,
  );
  const [categoryProducts, setCategoryProducts] = useState<IProduct[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [catalogTab, setCatalogTab] = useState<CategoryTabValue>("goods");

  useEffect(() => {
    fetchCategoryTree()
      .then(setTree)
      .finally(() => setIsLoadingTree(false));
  }, []);

  useEffect(() => {
    if (!categoryParam || !tree) return;

    const findCategory = (cats: ICategory[]): ICategory | null => {
      for (const c of cats) {
        if (c.id === categoryParam) return c;
        if (c.children) {
          const found = findCategory(c.children);
          if (found) return found;
        }
      }
      return null;
    };

    const found =
      findCategory(tree.goods) ??
      findCategory(tree.works) ??
      findCategory(tree.services);

    if (found) {
      setSelectedCategory(found);
      setIsLoadingProducts(true);
      fetchProducts({ categoryId: found.id })
        .then((r) => setCategoryProducts(r.products))
        .finally(() => setIsLoadingProducts(false));
    }
  }, [categoryParam, tree]);

  const handleCategoryClick = (category: ICategory) => {
    navigate(`/catalog?category=${category.id}`);
  };

  const handleProductClick = (product: IProduct) => {
    navigate(`/product/${product.id}`);
  };

  const handleBack = () => {
    setSelectedCategory(null);
    navigate("/catalog");
  };

  if (isLoadingTree) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
        <div className="flex min-w-0 items-center gap-4">
          <Skeleton className="h-9 w-52 max-w-full rounded-lg" />
          <div className="h-px min-w-6 flex-1 bg-border/50" />
        </div>
        <Skeleton className="h-14 w-full max-w-md rounded-full" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-[104px] rounded-[24px]" />
          ))}
        </div>
      </div>
    );
  }

  if (!tree) return null;

  if (selectedCategory) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBack}
            className="rounded-xl"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Каталог</span>
              <ChevronRight className="h-3 w-3" />
              <span>{selectedCategory.name}</span>
            </div>
            <h1 className="text-2xl font-bold text-foreground">
              {selectedCategory.name}
            </h1>
          </div>
        </div>

        {selectedCategory.children && selectedCategory.children.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {selectedCategory.children.map((child) => (
              <CategoryCard
                key={child.id}
                category={child}
                onClick={handleCategoryClick}
                compact
              />
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4 xl:gap-6">
          {isLoadingProducts
            ? Array.from({ length: 8 }, (_, i) => (
                <ProductCardSkeleton key={i} />
              ))
            : categoryProducts.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  onClick={handleProductClick}
                  animateOnHover={false}
                />
              ))}
        </div>
        {!isLoadingProducts && categoryProducts.length === 0 && (
          <p className="py-12 text-center text-muted-foreground">
            В данной категории пока нет товаров
          </p>
        )}
      </div>
    );
  }

  const goodsTotal = tree.goods.reduce((s, c) => s + c.productCount, 0);
  const worksTotal = tree.works.reduce((s, c) => s + c.productCount, 0);
  const servicesTotal = tree.services.reduce((s, c) => s + c.productCount, 0);
  const tabCounts: Record<CategoryTabValue, number> = {
    goods: goodsTotal,
    works: worksTotal,
    services: servicesTotal,
  };
  const tabNames: Record<CategoryTabValue, string> = {
    goods: "Товары",
    works: "Работы",
    services: "Услуги",
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
      <CategoryBlockTitle as="h1">Каталог</CategoryBlockTitle>

      <Tabs
        value={catalogTab}
        onValueChange={(v) => setCatalogTab(v as CategoryTabValue)}
      >
        <CategoryTabsBar
          activeTab={catalogTab}
          className="max-w-full sm:max-w-md"
          renderLabel={(t) => (
            <>
              {tabNames[t]}{" "}
              <span className="whitespace-nowrap text-[11px] font-medium leading-none text-brand-muted dark:text-muted-foreground">
                ({tabCounts[t]})
              </span>
            </>
          )}
        />

        {(["goods", "works", "services"] as const).map((type) => (
          <TabsContent
            key={type}
            value={type}
            className="animate-in fade-in-0 slide-in-from-bottom-1 space-y-8 duration-300 outline-none"
          >
            {tree[type]
              .filter((c) => c.children?.length)
              .map((parent) => (
                <div key={parent.id}>
                  <CategoryGroupTitle>{parent.name}</CategoryGroupTitle>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {parent.children!.map((child) => (
                      <CategoryCard
                        key={child.id}
                        category={child}
                        onClick={handleCategoryClick}
                        compact
                      />
                    ))}
                  </div>
                </div>
              ))}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};

export default CatalogPage;
