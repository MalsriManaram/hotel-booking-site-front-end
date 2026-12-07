import { useState } from "react";
import { ShieldCheck, Clock, Lock } from "lucide-react";
import { useGetPartnerBookingsQuery } from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { BookingListSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const STATUS_BADGE = {
  Pending_Payment: "bg-amber-100 text-amber-800 border-amber-200",
  Pending_Confirmation: "bg-amber-100 text-amber-800 border-amber-200",
  Confirmed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Checked_In: "bg-blue-100 text-blue-800 border-blue-200",
  Ongoing: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Completed: "bg-neutral-200 text-neutral-800 border-neutral-300",
  Canceled: "bg-red-100 text-red-800 border-red-200",
  No_Show: "bg-red-100 text-red-800 border-red-200",
  Expired: "bg-neutral-200 text-neutral-600 border-neutral-300",
};

const PAYOUT_BADGE = {
  Pending_Payment: "bg-neutral-100 text-neutral-700",
  Escrow_Held: "bg-blue-50 text-blue-800 border-blue-200",
  Payable: "bg-amber-50 text-amber-900 border-amber-300",
  Overdue: "bg-red-100 text-red-800 border-red-300 font-bold",
  Paid_To_Hotel: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Voided: "bg-neutral-100 text-neutral-500",
};

export default function PartnerBookingsManager() {
  const { formatPrice } = useCurrency();
  const [filter, setFilter] = useState("ALL");

  const { data, isLoading } = useGetPartnerBookingsQuery();
  const bookings = data?.bookings || [];

  const filtered = bookings.filter((b) => {
    if (filter === "ALL") return true;
    if (filter === "Pending_Payment") {
      return ["Pending_Payment", "Pending_Confirmation"].includes(b.status);
    }
    if (filter === "Active") {
      return ["Confirmed", "Checked_In", "Ongoing"].includes(b.status);
    }
    if (filter === "Canceled") {
      return ["Canceled", "No_Show", "Expired"].includes(b.status);
    }
    return b.status === filter;
  });

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5">
        <Lock className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
        <p>
          <strong>StayLux Admin-Mediated Reservations:</strong> StayLux Admin
          handles all guest communication, bank transfers, confirmations, and
          cancellations. Your room inventory updates automatically, and you see
          your exact <strong>Net Payout</strong> after website commission below.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: "ALL", label: `All (${bookings.length})` },
          { key: "Pending_Payment", label: "Pending Admin Verification" },
          { key: "Active", label: "Confirmed / Upcoming" },
          { key: "Completed", label: "Completed" },
          { key: "Canceled", label: "Canceled / Expired" },
        ].map((f) => (
          <Button
            key={f.key}
            size="sm"
            variant={filter === f.key ? "default" : "outline"}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <BookingListSkeleton count={4} />
      ) : filtered.length === 0 ? (
        <Card className="p-8 text-center rounded-2xl border-dashed">
          <p className="text-muted-foreground">
            No reservations found in this filter.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => {
            const qty = b.roomsCount || 1;
            const roomLabel = b.roomName || b.roomType;
            const finalAmt = Number(b.finalAmount) || 0;
            const commAmt = Number(b.commissionAmount) || 0;
            const netAmt = Number(b.hotelNetAmount ?? finalAmt - commAmt) || 0;

            return (
              <Card key={b._id} className="rounded-2xl shadow-sm">
                <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs bg-neutral-100 px-2 py-0.5 rounded font-semibold">
                        {b.bookingRef || b._id.slice(-6)}
                      </span>
                      <span className="font-bold text-base">
                        {b.hotelId?.name || "Property"}
                      </span>
                      <Badge variant="outline" className="capitalize">
                        {qty} × {roomLabel}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={`text-[11px] ${
                          STATUS_BADGE[b.status] || ""
                        }`}
                      >
                        {b.status.replace(/_/g, " ")}
                      </Badge>
                      {b.adminConfirmed ? (
                        <Badge
                          variant="outline"
                          className="text-[10px] bg-emerald-50 text-emerald-800 border-emerald-200 gap-1"
                        >
                          <ShieldCheck className="h-3 w-3" />
                          Verified by StayLux Admin
                        </Badge>
                      ) : !["Canceled", "Expired", "No_Show"].includes(
                          b.status
                        ) ? (
                        <Badge
                          variant="outline"
                          className="text-[10px] bg-amber-50 text-amber-800 border-amber-200 gap-1"
                        >
                          <Clock className="h-3 w-3" />
                          Hold — Admin Verifying Bank Transfer
                        </Badge>
                      ) : null}
                    </div>

                    <p className="text-sm text-neutral-800">
                      Guest: <strong>{b.guestName || "StayLux Guest"}</strong> •{" "}
                      {b.adults} Adults, {b.children} Children
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Check-in: {new Date(b.arrivalDate).toLocaleDateString()} →
                      Check-out:{" "}
                      {new Date(b.departureDate).toLocaleDateString()}
                    </p>
                    {b.specialRequests && (
                      <p className="text-xs text-neutral-600 italic">
                        Guest Note: &ldquo;{b.specialRequests}&rdquo;
                      </p>
                    )}
                    {b.cancellationReason && (
                      <p className="text-xs text-red-600">
                        Cancellation note: {b.cancellationReason}
                      </p>
                    )}
                  </div>

                  {/* Highlighted Net Payout Box */}
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 min-w-[230px] space-y-1 text-right shrink-0">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-emerald-800">
                      Net Payout You Receive
                    </p>
                    <p className="text-2xl font-bold text-emerald-700">
                      {formatPrice(netAmt)}
                    </p>
                    <p className="text-[11px] text-neutral-600">
                      Gross {formatPrice(finalAmt)} − {b.commissionRate ?? 10}%
                      cut ({formatPrice(commAmt)})
                    </p>
                    <div className="pt-1 flex justify-end gap-1.5 items-center">
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${
                          PAYOUT_BADGE[b.payoutStatus] || ""
                        }`}
                      >
                        {(b.payoutStatus || "Pending_Payment").replace(
                          /_/g,
                          " "
                        )}
                      </Badge>
                      {b.payoutDueDate &&
                        ["Escrow_Held", "Payable", "Overdue"].includes(
                          b.payoutStatus
                        ) && (
                          <span className="text-[10px] text-neutral-500">
                            Due{" "}
                            {new Date(b.payoutDueDate).toLocaleDateString()}
                          </span>
                        )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
