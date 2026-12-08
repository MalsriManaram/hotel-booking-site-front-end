import { useState } from "react";
import { ShieldCheck, Clock, Lock } from "lucide-react";
import { useGetPartnerBookingsQuery } from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import {
  FilamentBadge,
  FilamentTable,
} from "@/components/portal/FilamentTable";

const STATUS_TONE = {
  Pending_Payment: "warning",
  Pending_Confirmation: "warning",
  Confirmed: "success",
  Checked_In: "info",
  Ongoing: "success",
  Completed: "neutral",
  Canceled: "danger",
  No_Show: "danger",
  Expired: "neutral",
};

const PAYOUT_TONE = {
  Pending_Payment: "neutral",
  Escrow_Held: "info",
  Payable: "warning",
  Overdue: "danger",
  Paid_To_Hotel: "success",
  Voided: "neutral",
};

function formatSafeDate(val) {
  if (!val) return "—";
  const d = new Date(val);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
}

export default function PartnerBookingsManager() {
  const { formatPrice } = useCurrency();
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const { data, isLoading, isError, refetch } = useGetPartnerBookingsQuery();
  const bookings = data?.bookings || [];

  const pendingCount = bookings.filter((b) =>
    ["Pending_Payment", "Pending_Confirmation"].includes(b.status)
  ).length;
  const activeCount = bookings.filter((b) =>
    ["Confirmed", "Checked_In", "Ongoing"].includes(b.status)
  ).length;
  const completedCount = bookings.filter((b) => b.status === "Completed").length;
  const canceledCount = bookings.filter((b) =>
    ["Canceled", "No_Show", "Expired"].includes(b.status)
  ).length;

  const normalizedSearch = search.trim().toLowerCase();
  const filtered = bookings.filter((b) => {
    if (filter === "Pending_Payment") {
      if (!["Pending_Payment", "Pending_Confirmation"].includes(b.status)) {
        return false;
      }
    } else if (filter === "Active") {
      if (!["Confirmed", "Checked_In", "Ongoing"].includes(b.status)) {
        return false;
      }
    } else if (filter === "Canceled") {
      if (!["Canceled", "No_Show", "Expired"].includes(b.status)) return false;
    } else if (filter !== "ALL" && b.status !== filter) {
      return false;
    }

    if (!normalizedSearch) return true;
    return [b.bookingRef, b.hotelId?.name, b.roomName, b.guestName]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(normalizedSearch);
  });

  const tabs = [
    { id: "ALL", label: "All", count: bookings.length },
    {
      id: "Pending_Payment",
      label: "Pending Admin Verify",
      count: pendingCount,
      tone: "warning",
    },
    {
      id: "Active",
      label: "Confirmed / Upcoming",
      count: activeCount,
      tone: "success",
    },
    { id: "Completed", label: "Completed", count: completedCount },
    { id: "Canceled", label: "Canceled / Expired", count: canceledCount },
  ];

  const columns = [
    { key: "ref", label: "Ref & Property" },
    { key: "stay", label: "Guest & Stay" },
    { key: "status", label: "Reservation Status" },
    { key: "net", label: "Net Payout Breakdown" },
    { key: "payout", label: "Settlement Status", align: "right" },
  ];

  return (
    <FilamentTable
      title="Verified Reservations"
      description="Read-only schedule of guest stays coordinated by StayLux Admin, with your exact net payout per booking."
      banner={
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5">
          <Lock className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <p>
            <strong>StayLux Admin-Mediated Reservations:</strong> StayLux
            Admin handles all guest communication, bank transfers,
            confirmations, and cancellations. Your room inventory updates
            automatically.
          </p>
        </div>
      }
      tabs={tabs}
      activeTab={filter}
      onTabChange={setFilter}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search booking ref, property, or room..."
      columns={columns}
      rows={filtered}
      isLoading={isLoading}
      isError={isError}
      errorMessage="Could not load property reservations."
      onRetry={refetch}
      emptyTitle="No reservations found"
      emptyDescription="No reservations match the current filter or search."
      renderRow={(b) => {
        const qty = b.roomsCount || 1;
        const roomLabel = b.roomName || b.roomType;
        const finalAmt = Number(b.finalAmount ?? b.payment) || 0;
        const commAmt = Number(b.commissionAmount) || 0;
        const netAmt = Number(b.hotelNetAmount ?? finalAmt - commAmt) || 0;

        return (
          <>
            <td className="px-4 py-3.5 min-w-[200px]">
              <span className="font-mono text-[11px] font-bold bg-neutral-100 border border-neutral-200 text-neutral-800 px-1.5 py-0.5 rounded">
                {b.bookingRef || b._id.slice(-6)}
              </span>
              <p className="font-semibold text-neutral-950 mt-1 truncate max-w-[210px]">
                {b.hotelId?.name || "Property"}
              </p>
              <p className="text-[11px] text-neutral-500 capitalize">
                {qty} × {roomLabel}
              </p>
            </td>

            <td className="px-4 py-3.5 min-w-[200px]">
              <p className="font-medium text-neutral-900">
                {b.guestName || "StayLux Guest"}
              </p>
              <p className="text-[11px] text-neutral-600 tabular-nums whitespace-nowrap">
                {formatSafeDate(b.arrivalDate)} → {formatSafeDate(b.departureDate)}
              </p>
              <p className="text-[10px] text-neutral-400">
                {b.adults || 1} Adults, {b.children || 0} Children
              </p>
              {b.specialRequests && (
                <p
                  className="text-[11px] text-neutral-600 italic truncate max-w-[220px] mt-0.5"
                  title={b.specialRequests}
                >
                  &ldquo;{b.specialRequests}&rdquo;
                </p>
              )}
              {b.cancellationReason && (
                <p className="text-[11px] text-red-600 mt-0.5">
                  Canceled: {b.cancellationReason}
                </p>
              )}
            </td>

            <td className="px-4 py-3.5 whitespace-nowrap">
              <div className="flex flex-col items-start gap-1">
                <FilamentBadge tone={STATUS_TONE[b.status] || "neutral"}>
                  {String(b.status || "Pending").replace(/_/g, " ")}
                </FilamentBadge>
                {b.adminConfirmed ? (
                  <FilamentBadge tone="success" icon={ShieldCheck}>
                    Admin Verified
                  </FilamentBadge>
                ) : !["Canceled", "Expired", "No_Show"].includes(b.status) ? (
                  <FilamentBadge tone="warning" icon={Clock}>
                    Hold — Verifying
                  </FilamentBadge>
                ) : null}
              </div>
            </td>

            <td className="px-4 py-3.5 whitespace-nowrap">
              <p className="text-sm font-bold text-emerald-700 tabular-nums">
                {formatPrice(netAmt)}
              </p>
              <p className="text-[11px] text-neutral-500 tabular-nums">
                Gross {formatPrice(finalAmt)} − {b.commissionRate ?? 10}% (
                {formatPrice(commAmt)})
              </p>
            </td>

            <td className="px-4 py-3.5 text-right whitespace-nowrap">
              <div className="inline-flex flex-col items-end gap-1">
                <FilamentBadge tone={PAYOUT_TONE[b.payoutStatus] || "neutral"}>
                  {(b.payoutStatus || "Pending_Payment").replace(/_/g, " ")}
                </FilamentBadge>
                {b.payoutDueDate &&
                  ["Escrow_Held", "Payable", "Overdue"].includes(
                    b.payoutStatus
                  ) && (
                    <span className="text-[10px] text-neutral-500 tabular-nums">
                      Due {formatSafeDate(b.payoutDueDate)}
                    </span>
                  )}
              </div>
            </td>
          </>
        );
      }}
    />
  );
}
