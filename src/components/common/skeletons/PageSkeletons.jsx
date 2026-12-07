import { Skeleton } from "@/components/ui/skeleton";
import { KpiRowSkeleton, TableSkeleton } from "./ListSkeletons";

export function DashboardShellSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 min-h-screen space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-9 w-72" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-10 w-40 rounded-xl" />
      </div>
      <KpiRowSkeleton count={4} />
      <div className="flex flex-wrap gap-2 border-b pb-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-28 rounded-xl" />
        ))}
      </div>
      <TableSkeleton rows={5} columns={5} />
    </div>
  );
}

export function FormCardSkeleton({ fields = 5 }) {
  return (
    <div className="rounded-2xl border bg-white p-6 md:p-8 space-y-5">
      <div className="space-y-2">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="space-y-4">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        ))}
      </div>
      <Skeleton className="h-11 w-full rounded-xl" />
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
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-xl" />
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
      <TableSkeleton rows={4} columns={7} />
    </div>
  );
}
