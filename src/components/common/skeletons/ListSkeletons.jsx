import { Skeleton } from "@/components/ui/skeleton";

export function KpiRowSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-neutral-200/90 bg-white p-4 flex items-center justify-between gap-3"
        >
          <div className="space-y-2 flex-1 min-w-0">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-3 w-32" />
          </div>
          <Skeleton className="h-9 w-9 rounded-lg shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function PortalOverviewSkeleton({ theme = "admin" }) {
  const heroBg = theme === "partner" ? "bg-[#081513]" : "bg-[#0B0C10]";
  return (
    <div className="space-y-5">
      {/* Asymmetric 12-col Executive Deck Skeleton */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div
          className={`xl:col-span-7 rounded-2xl ${heroBg} p-6 border border-white/10 space-y-6`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2.5">
              <Skeleton className="h-3 w-40 bg-white/15" />
              <Skeleton className="h-11 w-48 bg-white/20" />
              <Skeleton className="h-3 w-64 bg-white/10" />
            </div>
            <Skeleton className="h-9 w-32 rounded-xl bg-white/15" />
          </div>
          <div className="pt-4 border-t border-white/10 space-y-3">
            <Skeleton className="h-2.5 w-full rounded-full bg-white/15" />
            <div className="grid grid-cols-3 gap-2.5">
              <Skeleton className="h-12 rounded-xl bg-white/10" />
              <Skeleton className="h-12 rounded-xl bg-white/10" />
              <Skeleton className="h-12 rounded-xl bg-white/10" />
            </div>
          </div>
        </div>

        <div className="xl:col-span-5 grid grid-cols-2 gap-3.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-neutral-200/90 bg-white p-4 flex flex-col justify-between space-y-4"
            >
              <div className="flex items-center justify-between">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-8 w-8 rounded-lg" />
              </div>
              <div className="space-y-1.5">
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-3 w-28" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Secondary Filament Panel Skeleton */}
      <TableSkeleton rows={4} columns={4} />
    </div>
  );
}

export function CardsGridSkeleton({
  count = 4,
  columns = 2,
  heightClass = "h-32",
}) {
  const gridCols =
    columns === 3
      ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
      : "grid-cols-1 md:grid-cols-2";

  return (
    <div className={`grid ${gridCols} gap-3.5`}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`rounded-xl border border-neutral-200/90 bg-white p-4 space-y-2.5 ${heightClass}`}
        >
          <div className="flex gap-3.5 items-center">
            <Skeleton className="w-16 h-16 rounded-lg shrink-0" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-3.5 w-1/3" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function BookingListSkeleton({ count = 4 }) {
  return <TableSkeleton rows={count} columns={5} />;
}

export function TableSkeleton({ rows = 5, columns = 5 }) {
  return (
    <div className="rounded-xl border border-neutral-200/90 bg-white overflow-hidden">
      {/* Filament Toolbar Skeleton */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-neutral-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-64 max-w-full" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-52 rounded-lg" />
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
      </div>

      {/* Table Header Skeleton */}
      <div
        className="px-4 py-3 bg-neutral-50/90 border-b border-neutral-200/80 grid gap-3"
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: columns }).map((_, c) => (
          <Skeleton key={c} className="h-3 w-3/4" />
        ))}
      </div>

      {/* Table Rows Skeleton */}
      <div className="divide-y divide-neutral-100">
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="px-4 py-3.5 grid gap-3 items-center"
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: columns }).map((_, c) => (
              <div key={c} className="space-y-1.5">
                <Skeleton className="h-3.5 w-4/5" />
                {c === 0 && <Skeleton className="h-2.5 w-3/5" />}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Footer Skeleton */}
      <div className="px-4 sm:px-5 py-3 border-t border-neutral-200/80 bg-neutral-50/50 flex items-center justify-between">
        <Skeleton className="h-3.5 w-36" />
        <Skeleton className="h-7 w-24 rounded-md" />
      </div>
    </div>
  );
}

export function ReviewListSkeleton({ count = 3 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-neutral-200/90 bg-white p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-full" />
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-2.5 w-24" />
              </div>
            </div>
            <Skeleton className="h-6 w-14 rounded-md" />
          </div>
          <Skeleton className="h-3.5 w-48" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
    </div>
  );
}
