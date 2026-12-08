import { useMemo, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Search,
  X,
} from "lucide-react";
import { TableSkeleton } from "@/components/common/skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const BADGE_TONES = {
  success: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  warning: "bg-amber-50 text-amber-800 ring-amber-600/25",
  danger: "bg-red-50 text-red-700 ring-red-600/20",
  info: "bg-sky-50 text-sky-700 ring-sky-600/20",
  purple: "bg-violet-50 text-violet-700 ring-violet-600/20",
  neutral: "bg-neutral-100 text-neutral-700 ring-neutral-500/20",
};

const TAB_COUNT_TONES = {
  warning: "bg-amber-100 text-amber-800",
  danger: "bg-red-100 text-red-700",
  success: "bg-emerald-100 text-emerald-800",
  info: "bg-sky-100 text-sky-700",
  neutral: "bg-neutral-100 text-neutral-600",
};

export const FilamentBadge = ({
  children,
  tone = "neutral",
  icon: Icon,
  className = "",
}) => {
  const toneCls = BADGE_TONES[tone] || BADGE_TONES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium ring-1 ring-inset whitespace-nowrap leading-5 ${toneCls} ${className}`}
    >
      {Icon && <Icon className="h-3 w-3 shrink-0" />}
      {children}
    </span>
  );
};

export const FilamentTable = ({
  title,
  description,
  tabs = [],
  activeTab,
  onTabChange,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search records...",
  headerActions = null,
  columns = [],
  rows = [],
  renderRow,
  rowKey = (row) => row._id || row.id,
  isLoading = false,
  isError = false,
  errorMessage = "Could not load records from the server.",
  onRetry,
  emptyTitle = "No records found",
  emptyDescription = "Try adjusting your search or filter criteria.",
  emptyAction = null,
  defaultPageSize = 10,
  banner = null,
}) => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);

  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, safePage, pageSize]);

  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  const handleTabSelect = (id) => {
    setPage(1);
    if (onTabChange) onTabChange(id);
  };

  const handleSearch = (val) => {
    setPage(1);
    if (onSearchChange) onSearchChange(val);
  };

  return (
    <div className="space-y-3.5">
      {isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-red-900">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            {errorMessage}
          </span>
          {onRetry && (
            <Button
              size="sm"
              variant="outline"
              onClick={onRetry}
              className="h-7 text-xs bg-white"
            >
              Retry
            </Button>
          )}
        </div>
      )}

      {banner}

      {/* Filament Segmented Tabs Bar */}
      {tabs.length > 0 && (
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-white border border-neutral-200/90 p-1 shadow-2xs max-w-full">
          {tabs.map((tab) => {
            const active = tab.id === activeTab;
            const countTone =
              TAB_COUNT_TONES[tab.tone || "neutral"] || TAB_COUNT_TONES.neutral;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabSelect(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  active
                    ? "bg-neutral-950 text-white shadow-xs"
                    : "text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100"
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count !== null && (
                  <span
                    className={`px-1.5 py-0.25 rounded-md text-[10px] font-bold tabular-nums leading-4 ${
                      active ? "bg-white/20 text-white" : countTone
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Filament Resource Card */}
      <div className="rounded-xl bg-white border border-neutral-200/90 shadow-xs overflow-hidden">
        {/* Table Toolbar Header */}
        {(title || onSearchChange || headerActions) && (
          <div className="px-4 sm:px-5 py-3.5 border-b border-neutral-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
            <div className="min-w-0">
              {title && (
                <h3 className="text-sm font-bold text-neutral-950 truncate">
                  {title}
                </h3>
              )}
              {description && (
                <p className="text-xs text-neutral-500 mt-0.5 truncate">
                  {description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {onSearchChange && (
                <div className="relative w-full sm:w-64">
                  <Search className="h-3.5 w-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    value={searchValue}
                    onChange={(e) => handleSearch(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="pl-8 pr-8 h-9 text-xs bg-neutral-50/70 border-neutral-200 focus:bg-white rounded-lg"
                  />
                  {searchValue && (
                    <button
                      type="button"
                      onClick={() => handleSearch("")}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
              {headerActions}
            </div>
          </div>
        )}

        {/* Table Body */}
        {isLoading ? (
          <div className="p-5">
            <TableSkeleton rows={5} columns={Math.max(4, columns.length)} />
          </div>
        ) : totalItems === 0 ? (
          <div className="px-6 py-12 text-center flex flex-col items-center justify-center gap-2.5">
            <div className="w-11 h-11 rounded-full bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-400">
              <Inbox className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-neutral-900">
              {emptyTitle}
            </p>
            <p className="text-xs text-neutral-500 max-w-sm">
              {emptyDescription}
            </p>
            {emptyAction && <div className="pt-1">{emptyAction}</div>}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200/80 bg-neutral-50/90">
                    {columns.map((col) => (
                      <th
                        key={col.key}
                        className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 whitespace-nowrap ${
                          col.align === "right"
                            ? "text-right"
                            : col.align === "center"
                            ? "text-center"
                            : "text-left"
                        } ${col.className || ""}`}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-xs text-neutral-800">
                  {paginatedRows.map((row, idx) => (
                    <tr
                      key={rowKey(row, idx)}
                      className="hover:bg-neutral-50/80 transition-colors align-middle"
                    >
                      {renderRow(row, idx)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Filament Footer Bar with Pagination */}
            <div className="px-4 sm:px-5 py-3 border-t border-neutral-200/80 bg-neutral-50/50 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-600">
              <p className="tabular-nums">
                Showing{" "}
                <strong className="text-neutral-900">{startIdx}</strong> to{" "}
                <strong className="text-neutral-900">{endIdx}</strong> of{" "}
                <strong className="text-neutral-900">{totalItems}</strong>{" "}
                {totalItems === 1 ? "result" : "results"}
              </p>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-[11px] text-neutral-500">
                  <span>Per page</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    className="h-7 rounded-md border border-neutral-200 bg-white px-2 text-xs font-medium text-neutral-800 focus:outline-none focus:ring-1 focus:ring-neutral-400"
                  >
                    {[10, 25, 50].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>

                {totalPages > 1 && (
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="h-7 px-2 rounded-md bg-white"
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Button>
                    <span className="px-2 text-[11px] font-semibold text-neutral-700 tabular-nums">
                      {safePage} / {totalPages}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={safePage >= totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                      className="h-7 px-2 rounded-md bg-white"
                      aria-label="Next page"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default FilamentTable;
