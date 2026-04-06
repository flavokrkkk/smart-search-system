import { memo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Ban, Eye, Heart, Package } from "lucide-react";
import type { IProduct } from "../model/types";
import { SemanticMatchStars } from "./SemanticMatchStars";
import { cn } from "@/shared/lib/mergeClass";

interface ProductCardProps {
  product: IProduct;
  onClick?: (product: IProduct) => void;
  className?: string;
  /** Hover: масштаб, тень, z-index. По умолчанию true (например, главная). */
  animateOnHover?: boolean;
  /** Скрыть nm_id из выдачи и запомнить для заголовка Not-Interested (только поиск). */
  onMarkNotInterested?: (product: IProduct) => void;
}

const formatPrice = (price: number): string =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(price);

/** Короткая дуга, почти без «разгона»; тень в том же темпе */
const hoverLiftTransition = {
  type: "tween" as const,
  duration: 0.12,
  ease: "linear" as const,
};

const tapTransition = {
  type: "tween" as const,
  duration: 0.12,
  ease: "easeOut" as const,
};

export const ProductCard = memo(function ProductCard({
  product,
  onClick,
  className,
  animateOnHover = true,
  onMarkNotInterested,
}: ProductCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const reduceMotion = useReducedMotion();
  const hoverMotionEnabled =
    animateOnHover && !reduceMotion;
  const categoryLabel =
    product.categoryPath[product.categoryPath.length - 1] ?? "—";
  const showImage = Boolean(product.imageUrl) && !imageFailed;
  const nmIdForDismiss =
    product.nmId ??
    (product.id.startsWith("nm-") ? Number.parseInt(product.id.slice(3), 10) : NaN);
  const showNotInterested =
    Boolean(onMarkNotInterested) && Number.isFinite(nmIdForDismiss);

  return (
    <div className={cn("relative w-full", className)}>
      <motion.button
        type="button"
        onClick={() => onClick?.(product)}
        aria-label={
          product.semanticMatchStars
            ? `${product.name}, релевантность по запросу, недавним покупкам и организации`
            : `${product.name}, ${formatPrice(product.price)}`
        }
        initial={false}
        whileHover={
          hoverMotionEnabled
            ? {
                scaleX: 1.1,
                scaleY: 1.05,
                y: -3,
                transition: hoverLiftTransition,
              }
            : undefined
        }
        whileTap={
          hoverMotionEnabled
            ? { scale: 0.99, transition: tapTransition }
            : undefined
        }
        style={{ transformOrigin: "center center" }}
        className={cn(
          "group relative z-0 flex w-full cursor-pointer flex-col rounded-[48px] bg-white p-7 text-left",
          "border border-brand-line shadow-[0_4px_20px_rgba(26,26,26,0.07)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-main/30 focus-visible:ring-offset-2",
          "dark:border-white/10 dark:bg-card dark:shadow-[0_4px_24px_rgba(0,0,0,0.25)]",
          hoverMotionEnabled &&
            cn(
              "transition-shadow duration-150 ease-linear",
              "hover:z-30 hover:border-brand-line",
              "hover:shadow-[0_32px_64px_-16px_rgba(26,26,26,0.2),0_16px_40px_-12px_rgba(26,26,26,0.12)]",
              "dark:hover:border-white/10 dark:hover:shadow-[0_36px_72px_-14px_rgba(0,0,0,0.5),0_20px_48px_-16px_rgba(0,0,0,0.38)]",
            ),
        )}
      >
      <div
        className={cn(
          "relative aspect-4/3 w-full overflow-hidden rounded-[24px] bg-brand-pale",
          "dark:bg-muted",
        )}
      >
        {showImage ? (
          <img
            src={product.imageUrl}
            alt=""
            className="h-full w-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Package
              className="h-14 w-14 text-brand-slate/60 dark:text-muted-foreground/40"
              strokeWidth={1.25}
              aria-hidden
            />
          </div>
        )}
      </div>

      <span
        className={cn(
          "mt-4 inline-flex w-fit max-w-full rounded-full bg-brand-line/80 px-3 py-1",
          "text-[9px] font-medium uppercase tracking-[0.06em] text-brand-slate",
          "dark:bg-muted dark:text-muted-foreground",
        )}
      >
        <span className="truncate">{categoryLabel}</span>
      </span>

      <h3
        className={cn(
          "mt-2 line-clamp-2 text-lg font-bold leading-snug text-brand-ink md:text-xl",
          "dark:text-foreground",
        )}
      >
        {product.name}
      </h3>

      <p
        className={cn(
          "mt-2 line-clamp-2 text-sm leading-[1.4] text-brand-muted",
          "dark:text-muted-foreground",
        )}
      >
        {product.description}
      </p>

      {product.semanticMatchStars ? (
        <SemanticMatchStars className="mt-4" stars={product.semanticMatchStars} />
      ) : null}

      <div
        className="mx-0.5 my-5 h-px shrink-0 bg-brand-gray-blue/80 dark:bg-border/70"
        aria-hidden
      />

      <div className="mt-auto flex items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          {product.semanticMatchStars ? null : (
            <>
              <p
                className={cn(
                  "text-2xl font-bold tracking-tight text-brand-ink md:text-[26px]",
                  "dark:text-foreground",
                )}
              >
                {formatPrice(product.price)}
              </p>
              <p
                className={cn(
                  "mt-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-brand-slate",
                  "dark:text-muted-foreground",
                )}
              >
                {`за ${product.unit}`}
              </p>
            </>
          )}
        </div>
        <div
          className={cn(
            "flex shrink-0 items-center gap-3 text-[13px] tabular-nums text-brand-slate",
            "dark:text-muted-foreground",
          )}
        >
          <span className="flex items-center gap-1">
            <Eye className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden />
            {product.views.toLocaleString("ru-RU")}
          </span>
          <span
            className={cn(
              "flex items-center gap-1",
              hoverMotionEnabled &&
                "transition-[color,transform] duration-200 ease-out group-hover:text-brand-main dark:group-hover:text-foreground",
            )}
          >
            <Heart
              className={cn(
                "h-4 w-4 shrink-0",
                hoverMotionEnabled &&
                  "transition-transform duration-200 ease-out group-hover:scale-105",
              )}
              strokeWidth={1.5}
              aria-hidden
            />
            {product.offersCount.toLocaleString("ru-RU")}
          </span>
        </div>
      </div>
    </motion.button>

      {showNotInterested ? (
        <button
          type="button"
          className={cn(
            "absolute right-5 top-5 z-20 flex items-center gap-1 rounded-full border border-brand-line bg-white/95 px-2.5 py-1",
            "text-[11px] font-semibold text-brand-slate shadow-sm backdrop-blur-sm",
            "transition-colors hover:border-destructive/40 hover:text-destructive",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-main/30",
            "dark:border-white/15 dark:bg-card/95 dark:text-muted-foreground dark:hover:text-destructive",
          )}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onMarkNotInterested?.(product);
          }}
        >
          <Ban className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden />
          Не интересно
        </button>
      ) : null}
    </div>
  );
});
