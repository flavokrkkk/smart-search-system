import { Skeleton } from "@/shared/ui/skeleton";

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col rounded-[32px] border border-black/4 bg-white p-6 shadow-[0_4px_24px_rgba(15,23,42,0.06)] dark:border-white/10 dark:bg-card dark:shadow-black/15">
      <Skeleton className="aspect-4/3 w-full rounded-[24px]" />
      <Skeleton className="mt-4 h-6 w-28 rounded-full" />
      <Skeleton className="mt-2 h-6 w-full rounded-md" />
      <Skeleton className="mt-1 h-6 w-[80%] rounded-md" />
      <Skeleton className="mt-2 h-4 w-full rounded-md" />
      <Skeleton className="mt-1 h-4 w-full rounded-md" />
      <div className="mx-0.5 my-5 h-px bg-border/40" />
      <div className="mt-auto flex items-end justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-8 w-28 rounded-md" />
          <Skeleton className="h-3 w-16 rounded-md" />
        </div>
        <Skeleton className="h-5 w-24 rounded-md" />
      </div>
    </div>
  );
}
