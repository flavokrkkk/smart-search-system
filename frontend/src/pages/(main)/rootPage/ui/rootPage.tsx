import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { Header } from "@/widgets/header";
import { InnGateDialog } from "@/widgets/innGate";
import { Skeleton } from "@/shared/ui/skeleton";

const PageFallback = () => (
  <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
    <Skeleton className="h-10 w-64 rounded-xl" />
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4 xl:gap-6">
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className="h-64 rounded-2xl" />
      ))}
    </div>
  </div>
);

const RootPage = () => {
  return (
    <div className="min-h-screen bg-neutral-100">
      <InnGateDialog />
      <Header />
      <Suspense fallback={<PageFallback />}>
        <main className="w-full">
          <Outlet />
        </main>
      </Suspense>
    </div>
  );
};

export default RootPage;
