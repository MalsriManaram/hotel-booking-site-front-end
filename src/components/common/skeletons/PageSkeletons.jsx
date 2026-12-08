import { Skeleton } from "@/components/ui/skeleton";
import { PortalOverviewSkeleton, TableSkeleton } from "./ListSkeletons";

export function DashboardShellSkeleton({ theme = "admin" }) {
  const railBg = theme === "partner" ? "bg-[#081513]" : "bg-[#0B0C10]";
  const canvasBg = theme === "partner" ? "bg-[#f3f5f3]" : "bg-[#f4f2ec]";

  return (
    <div className={`min-h-screen flex w-full ${canvasBg}`}>
      {/* Dark Sidebar Rail Skeleton */}
      <aside
        className={`hidden lg:flex flex-col w-64 shrink-0 h-screen sticky top-0 ${railBg} border-r border-white/10 p-4 space-y-5`}
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
          <Skeleton className="h-9 w-9 rounded-xl bg-white/15 shrink-0" />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-4 w-24 bg-white/20" />
            <Skeleton className="h-2.5 w-28 bg-white/10" />
          </div>
        </div>
        <Skeleton className="h-14 w-full rounded-xl bg-white/10" />
        <div className="space-y-2 flex-1">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full rounded-xl bg-white/10" />
          ))}
        </div>
        <div className="pt-3 border-t border-white/10 flex items-center gap-2.5">
          <Skeleton className="h-8 w-8 rounded-full bg-white/15" />
          <div className="space-y-1 flex-1">
            <Skeleton className="h-3 w-24 bg-white/15" />
            <Skeleton className="h-2.5 w-16 bg-white/10" />
          </div>
        </div>
      </aside>

      {/* Main Column Skeleton */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white/90 border-b border-neutral-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-44" />
            <Skeleton className="h-2.5 w-32" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-20 rounded-xl" />
            <Skeleton className="h-9 w-24 rounded-xl" />
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
          <div className="pb-4 border-b border-neutral-200/80 space-y-2">
            <Skeleton className="h-8 w-72" />
            <Skeleton className="h-3.5 w-96 max-w-full" />
          </div>
          <PortalOverviewSkeleton theme={theme} />
        </main>
      </div>
    </div>
  );
}

export function FormCardSkeleton({ fields = 6 }) {
  return (
    <div className="w-full space-y-4">
      <div className="rounded-xl border border-neutral-200/90 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-52" />
            <Skeleton className="h-3 w-80 max-w-full" />
          </div>
          <Skeleton className="h-6 w-28 rounded-md" />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {Array.from({ length: fields }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-9 w-full rounded-lg" />
            </div>
          ))}
        </div>
        <div className="flex justify-end pt-2">
          <Skeleton className="h-9 w-40 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function AboutUsSkeleton() {
  return (
    <main className="px-4 md:px-8 py-12">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="space-y-3">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-12 w-80 max-w-full" />
          <Skeleton className="h-5 w-[32rem] max-w-full" />
        </div>
        <Skeleton className="h-[360px] md:h-[420px] w-full rounded-3xl" />
        <Skeleton className="h-44 w-full rounded-3xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Skeleton className="h-72 w-full rounded-3xl" />
          <Skeleton className="h-72 w-full rounded-3xl" />
        </div>
      </div>
    </main>
  );
}

export function ContactUsSkeleton() {
  return (
    <main className="py-12 px-4 md:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        <div className="space-y-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-12 w-72 max-w-full" />
          <Skeleton className="h-5 w-[30rem] max-w-full" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Skeleton className="h-[440px] w-full rounded-3xl" />
          <Skeleton className="h-[440px] w-full rounded-3xl" />
        </div>
        <Skeleton className="h-80 md:h-96 w-full rounded-3xl" />
      </div>
    </main>
  );
}

export function AccountProfileSkeleton() {
  return (
    <main className="min-h-screen pb-16">
      <Skeleton className="w-full h-64 md:h-72 rounded-none" />
      <div className="mt-[-64px] md:mt-[-88px] flex flex-col items-center px-4 space-y-3">
        <Skeleton className="w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-white" />
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-6 w-40 rounded-full" />
      </div>
      <div className="max-w-6xl mx-auto px-4 mt-10 space-y-4">
        <div className="flex gap-2 border-b pb-3">
          <Skeleton className="h-9 w-36 rounded-xl" />
          <Skeleton className="h-9 w-36 rounded-xl" />
          <Skeleton className="h-9 w-36 rounded-xl" />
        </div>
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-44 w-full rounded-2xl" />
      </div>
    </main>
  );
}

export function InventorySkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-neutral-200/90 bg-white p-4 space-y-2.5"
          >
            <Skeleton className="h-4 w-40" />
            <div className="grid grid-cols-3 gap-2">
              <Skeleton className="h-9 w-full rounded-lg" />
              <Skeleton className="h-9 w-full rounded-lg" />
              <Skeleton className="h-9 w-full rounded-lg" />
            </div>
          </div>
        ))}
      </div>
      <TableSkeleton rows={5} columns={7} />
    </div>
  );
}
