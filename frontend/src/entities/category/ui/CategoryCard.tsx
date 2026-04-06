import { memo } from "react";
import {
  Monitor,
  Sparkles,
  Hammer,
  PenTool,
  Apple,
  Armchair,
  HardHat,
  Code,
  Factory,
  GraduationCap,
  Heart,
  Truck,
  Folder,
  ChevronRight,
} from "lucide-react";
import type { ICategory } from "../model/types";
import { cn } from "@/shared/lib/mergeClass";

const iconMap: Record<string, React.FC<{ className?: string }>> = {
  Monitor,
  Sparkles,
  Hammer,
  PenTool,
  Apple,
  Armchair,
  HardHat,
  Code,
  Factory,
  GraduationCap,
  Heart,
  Truck,
};

interface CategoryCardProps {
  category: ICategory;
  onClick?: (category: ICategory) => void;
  className?: string;
  compact?: boolean;
}

function ReferenceCategoryCard({
  category,
  onClick,
  className,
  compact,
}: CategoryCardProps) {
  const Icon = category.icon ? (iconMap[category.icon] ?? Folder) : Folder;

  const label = `${category.name}, ${category.productCount} позиций`;

  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => onClick?.(category)}
      className={cn(
        "group relative flex w-full min-w-0 items-center gap-4 overflow-hidden rounded-[40px] cursor-pointer border border-brand-gray-blue bg-white text-left",
        "transition-[box-shadow,transform,border-color,background-color] duration-300 ease-out",
        "hover:border-brand-main/25 hover:bg-white/90 hover:backdrop-blur-[2px]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-main/35 focus-visible:ring-offset-2",
        "dark:border-border/40 dark:bg-card dark:hover:bg-card/95",
        compact ? "px-5 py-4 sm:px-6 sm:py-5" : "px-6 py-6",
        className,
      )}
    >
      <div
        className={cn(
          "relative flex shrink-0 items-center justify-center rounded-[12px] bg-brand-pale transition-colors duration-300",
          "dark:bg-muted",
          compact ? "h-12 w-12 sm:h-14 sm:w-14" : "h-14 w-14",
        )}
      >
        <Icon
          className={cn(
            "text-brand-ink transition-colors duration-300 group-hover:text-brand-main",
            "dark:text-foreground dark:group-hover:text-brand-main",
            compact
              ? "h-[22px] w-[22px] sm:h-[26px] sm:w-[26px]"
              : "h-[26px] w-[26px]",
          )}
          strokeWidth={1.5}
        />
      </div>

      <div className="min-w-0 flex-1 py-0.5">
        <p
          className={cn(
            "truncate font-bold leading-snug text-brand-ink dark:text-foreground",
            compact ? "text-[14px] sm:text-[15px]" : "text-[15px]",
          )}
        >
          {category.name}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex min-h-[26px] items-center rounded-md px-2.5 text-sm font-medium tabular-nums",
              "bg-brand-line/70 text-brand-muted",
              "transition-colors duration-300",
              "group-hover:bg-brand-red/10 group-hover:text-brand-red",
              "dark:bg-muted dark:text-muted-foreground dark:group-hover:bg-brand-red/15 dark:group-hover:text-brand-red",
            )}
          >
            {category.productCount}
          </span>
          <span
            className={cn(
              "text-[11px] font-medium uppercase tracking-[0.08em] text-brand-muted",
              "dark:text-muted-foreground",
            )}
          >
            позиций
          </span>
        </div>
      </div>

      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center"
        aria-hidden
      >
        <span
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-full",
            "bg-brand-main",
            "text-white shadow-[0_4px_16px_rgba(38,75,130,0.35)]",
            "scale-90 opacity-0 transition-all duration-300 ease-out",
            "group-hover:scale-100 group-hover:opacity-100",
          )}
        >
          <ChevronRight className="h-5 w-5" strokeWidth={2.5} />
        </span>
      </div>
    </button>
  );
}

export const CategoryCard = memo(function CategoryCard(
  props: CategoryCardProps,
) {
  return <ReferenceCategoryCard {...props} compact={props.compact ?? true} />;
});
