import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { LayoutGrid, Hammer, Briefcase } from "lucide-react";
import { TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { cn } from "@/shared/lib/mergeClass";

export const CATEGORY_TAB_ORDER = ["goods", "works", "services"] as const;
export type CategoryTabValue = (typeof CATEGORY_TAB_ORDER)[number];

const TAB_META: Record<
  CategoryTabValue,
  { defaultLabel: string; Icon: LucideIcon }
> = {
  goods: { defaultLabel: "Товары", Icon: LayoutGrid },
  works: { defaultLabel: "Работы", Icon: Hammer },
  services: { defaultLabel: "Услуги", Icon: Briefcase },
};

interface CategoryTabsBarProps {
  activeTab: string;
  className?: string;
  renderLabel?: (tab: CategoryTabValue) => ReactNode;
}

export function CategoryTabsBar({
  activeTab,
  className,
  renderLabel,
}: CategoryTabsBarProps) {
  const idx = Math.max(
    0,
    CATEGORY_TAB_ORDER.indexOf(activeTab as CategoryTabValue),
  );

  return (
    <div
      className={cn(
        "relative mb-6 w-full max-w-md rounded-full bg-brand-pale p-3.5",
        "shadow-[0_2px_16px_rgba(38,75,130,0.08)]",
        "dark:bg-muted/90 dark:shadow-black/10",
        className,
      )}
    >
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-1.5 bottom-1.5 left-1.5",
          "w-[calc((100%-12px)/3)] rounded-full bg-white",
          "shadow-[0_2px_12px_rgba(38,75,130,0.12),0_1px_3px_rgba(38,75,130,0.06)]",
          "transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform",
          "dark:bg-card dark:shadow-md",
        )}
        style={{ transform: `translateX(calc(${idx} * 100%))` }}
      />
      <TabsList
        variant="line"
        className="relative z-10 flex h-auto w-full gap-0 rounded-none border-0 bg-transparent p-0 shadow-none dark:bg-transparent"
      >
        {CATEGORY_TAB_ORDER.map((tab) => {
          const { defaultLabel } = TAB_META[tab];
          const label = renderLabel ? renderLabel(tab) : defaultLabel;
          return (
            <TabsTrigger
              key={tab}
              value={tab}
              className={cn(
                "group flex min-h-0 flex-1 cursor-pointer flex-col items-center gap-1 rounded-full border-0 px-2 py-3 shadow-none",
                "outline-none transition-colors duration-300",
                "text-brand-muted data-[state=active]:text-brand-ink",
                "data-[state=active]:bg-transparent dark:data-[state=active]:bg-transparent",
                "dark:text-muted-foreground dark:data-[state=active]:text-foreground",
                "[&_svg]:transition-colors [&_svg]:duration-300",
                "[&_svg]:text-brand-muted data-[state=active]:[&_svg]:text-brand-main",
                "dark:[&_svg]:text-muted-foreground dark:data-[state=active]:[&_svg]:text-brand-main",
                "font-medium data-[state=active]:font-bold",
                "after:hidden",
                "focus-visible:ring-2 focus-visible:ring-brand-main/35 focus-visible:ring-offset-2 focus-visible:outline-none",
                "disabled:pointer-events-none disabled:opacity-50",
              )}
            >
              <div className="flex items-center gap-2">
                {/* <Icon className="h-5 w-5" strokeWidth={1.5} /> */}
                <span className="text-center text-sm leading-tight">
                  {label}
                </span>
              </div>
            </TabsTrigger>
          );
        })}
      </TabsList>
    </div>
  );
}

interface CategoryBlockTitleProps {
  children: ReactNode;
  icon?: LucideIcon;
  as?: "h1" | "h2";
  /** Горизонтальная линия справа от заголовка */
  showRule?: boolean;
  /** Крупный заголовок секции (тот же стиль без градиента) */
  prominent?: boolean;
}

export function CategoryBlockTitle({
  children,
  icon: Icon,
  as: titleTag = "h2",
  showRule = true,
  prominent = false,
}: CategoryBlockTitleProps) {
  const titleClass = cn(
    "font-bold tracking-tight text-brand-ink dark:text-foreground",
    prominent
      ? "text-2xl leading-tight sm:text-3xl"
      : cn("truncate", titleTag === "h1" ? "text-2xl" : "text-xl"),
  );
  const title =
    titleTag === "h1" ? (
      <h1 className={titleClass}>{children}</h1>
    ) : (
      <h2 className={titleClass}>{children}</h2>
    );

  return (
    <div className="mb-6 flex min-w-0 items-center gap-4">
      <div className="flex min-w-0 shrink-0 items-center gap-2.5">
        {Icon && (
          <Icon
            className="h-5 w-5 shrink-0 text-brand-main"
            strokeWidth={1.5}
          />
        )}
        {title}
      </div>
      {showRule && (
        <div
          className="h-px min-w-6 flex-1 bg-brand-gray-blue dark:bg-border/70"
          aria-hidden
        />
      )}
    </div>
  );
}

interface CategoryGroupTitleProps {
  children: ReactNode;
}

export function CategoryGroupTitle({ children }: CategoryGroupTitleProps) {
  return (
    <div className="mb-4 flex min-w-0 items-center gap-4">
      <h3 className="shrink-0 text-lg font-bold leading-tight tracking-tight text-brand-ink dark:text-foreground">
        {children}
      </h3>
      <div
        className="h-px min-w-6 flex-1 bg-brand-gray-blue dark:bg-border/70"
        aria-hidden
      />
    </div>
  );
}
