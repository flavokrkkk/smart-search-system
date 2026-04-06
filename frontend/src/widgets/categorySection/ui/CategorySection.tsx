import { useState, useEffect, memo } from "react";
import { useNavigate } from "react-router-dom";
import {
  fetchCategoryTree,
  type ICategoryTree,
  CategoryCard,
  type ICategory,
} from "@/entities/category";
import { Skeleton } from "@/shared/ui/skeleton";
import { Tabs, TabsContent } from "@/shared/ui/tabs";
import {
  CategoryTabsBar,
  CategoryBlockTitle,
  CategoryGroupTitle,
  type CategoryTabValue,
} from "./CategoryTabsBar";

interface CategorySectionProps {
  className?: string;
}

export const CategorySection = memo(function CategorySection({
  className,
}: CategorySectionProps) {
  const [tree, setTree] = useState<ICategoryTree | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [tab, setTab] = useState<CategoryTabValue>("goods");
  const navigate = useNavigate();

  useEffect(() => {
    fetchCategoryTree()
      .then(setTree)
      .finally(() => setIsLoading(false));
  }, []);

  const handleCategoryClick = (category: ICategory) => {
    navigate(`/catalog?category=${category.id}`);
  };

  if (isLoading) {
    return (
      <section className={className}>
        <Skeleton className="mb-6 h-11 w-80 max-w-full rounded-lg" />
        <Skeleton className="mb-6 h-14 w-full max-w-md rounded-full" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-[104px] rounded-[24px]" />
          ))}
        </div>
      </section>
    );
  }

  if (!tree) return null;

  return (
    <section className={className}>
      <CategoryBlockTitle showRule={false} prominent>
        Каталог продукции
      </CategoryBlockTitle>

      <Tabs
        value={tab}
        className=" flex justify-center items-center"
        onValueChange={(v) => setTab(v as CategoryTabValue)}
      >
        <CategoryTabsBar activeTab={tab} />

        {(["goods", "works", "services"] as const).map((type) => (
          <TabsContent
            key={type}
            value={type}
            className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300 outline-none"
          >
            {tree[type].some((c) => c.children?.length) && (
              <div className="mt-0 space-y-8">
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
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
});
