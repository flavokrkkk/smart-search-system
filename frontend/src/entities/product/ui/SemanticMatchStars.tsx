import { memo } from "react";
import { Search, Shield, ShoppingCart, type LucideIcon } from "lucide-react";
import type { ISemanticMatchStars } from "../model/types";
import { cn } from "@/shared/lib/mergeClass";

const DIMENSIONS: {
  key: keyof ISemanticMatchStars;
  label: string;
  title: string;
  Icon: LucideIcon;
}[] = [
  {
    key: "matchesOrganization",
    label: "Деятельность",
    title: "Наиболее соответствует профилю вашей организации в этой выдаче",
    Icon: Shield,
  },
  {
    key: "matchesRecent",
    label: "Недавние покупки",
    title: "Наиболее схож с вашими недавними покупками в этой выдаче",
    Icon: ShoppingCart,
  },
  {
    key: "matchesQuery",
    label: "Запрос в выдаче",
    title: "Наиболее соответствует вашему поисковому запросу в этой выдаче",
    Icon: Search,
  },
];

interface SemanticMatchStarsProps {
  stars: ISemanticMatchStars;
  className?: string;
}

export const SemanticMatchStars = memo(function SemanticMatchStars({
  stars,
  className,
}: SemanticMatchStarsProps) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-brand-gray-blue/90 bg-linear-to-b from-white to-brand-pale/35 px-3 py-3 sm:px-4 sm:py-3.5",
        "dark:border-white/12 dark:from-card dark:to-card/95",
        className,
      )}
      role="group"
      aria-label="Релевантность по сравнению с другими результатами на странице"
    >
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
        {DIMENSIONS.map(({ key, label, title, Icon }) => {
          const active = stars[key];
          return (
            <div
              key={key}
              className="flex min-w-0 flex-col items-center gap-1.5 text-center"
              title={title}
            >
              <div
                className={cn(
                  "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-[border-color,box-shadow,background-color,color] duration-200 sm:h-9 sm:w-9",
                  active
                    ? cn(
                        "border-brand-main bg-white text-brand-main",
                        "shadow-[0_0_0_1px_rgba(38,75,130,0.08),0_6px_20px_-4px_rgba(38,75,130,0.28)]",
                        "dark:border-primary dark:bg-card dark:text-primary",
                        "dark:shadow-[0_0_0_1px_rgba(255,255,255,0.06),0_8px_24px_-6px_rgba(96,165,250,0.35)]",
                      )
                    : cn(
                        "border-brand-line/80 bg-brand-pale/30 text-brand-slate/45",
                        "dark:border-white/10 dark:bg-muted/25 dark:text-muted-foreground/45",
                      ),
                )}
                aria-hidden
              >
                <Icon
                  className="h-3.5 w-3.5 sm:h-4 sm:w-4"
                  strokeWidth={active ? 1.95 : 1.15}
                />
              </div>
              <span
                className={cn(
                  "w-full px-px text-[6.5px] font-bold uppercase leading-[1.12] tracking-[0.05em] sm:text-[7.5px] sm:tracking-[0.06em]",
                  active
                    ? "text-brand-ink dark:text-foreground"
                    : "text-brand-slate/55 dark:text-muted-foreground/65",
                )}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
});
