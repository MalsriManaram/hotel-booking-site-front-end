import {
  AlertTriangle,
  ArrowRight,
  BedDouble,
  Building2,
  CalendarCheck2,
  CalendarRange,
  CheckCircle2,
  Clock,
  DollarSign,
  KeyRound,
  Landmark,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useCurrency } from "@/lib/currency";
import { PortalOverviewSkeleton } from "@/components/common/skeletons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const APPROVAL_BADGE = {
  approved: {
    label: "Live on StayLux",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  pending: {
    label: "Pending Admin Verification",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  rejected: {
    label: "Needs Revision",
    className: "bg-red-50 text-red-700 border-red-200",
  },
  suspended: {
    label: "Paused",
    className: "bg-neutral-100 text-neutral-700 border-neutral-200",
  },
};

const BOOKING_BADGE = {
  Pending_Payment: "bg-amber-50 text-amber-800 border-amber-200",
  Pending_Confirmation: "bg-amber-50 text-amber-800 border-amber-200",
  Confirmed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Checked_In: "bg-blue-50 text-blue-800 border-blue-200",
  Ongoing: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Completed: "bg-neutral-100 text-neutral-700 border-neutral-200",
  Canceled: "bg-red-50 text-red-700 border-red-200",
  No_Show: "bg-red-50 text-red-700 border-red-200",
  Expired: "bg-neutral-100 text-neutral-500 border-neutral-200",
};

const formatDateShort = (val) => {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const PartnerOverviewPanel = ({
  stats,
  loadingStats,
  hotels = [],
  bookings = [],
  partnerProfile,
  missingBankDetails,
  onNavigate,
  onOpenCreate,
}) => {
  const { formatPrice } = useCurrency();

  const liveHotels = hotels.filter(
    (h) => !h.approvalStatus || h.approvalStatus === "approved"
  );
  const pendingHotels = hotels.filter((h) => h.approvalStatus === "pending");

  const netEarnings = stats?.netEarnings || 0;
  const grossRevenue = stats?.grossRevenue || 0;
  const payoutPaid = stats?.payoutPaid || 0;
  const payoutPayable = stats?.payoutPayable || 0;
  const payoutOverdue = stats?.payoutOverdue || 0;
  const settlementDenom = Math.max(1, netEarnings, payoutPaid + payoutPayable);
  const paidPct = Math.min(100, Math.round((payoutPaid / settlementDenom) * 100));
  const payablePct = Math.min(
    100 - paidPct,
    Math.round((payoutPayable / settlementDenom) * 100)
  );

  // Readiness checklist
  const checklist = [
    {
      id: "bank",
      label: "Payout Bank Account Configured",
      done: !missingBankDetails && Boolean(partnerProfile?.payoutBankDetails?.accountNumber),
      cta: "Add Bank Details",
      action: () => onNavigate("bank"),
    },
    {
      id: "property",
      label: "Property Submitted to StayLux",
      done: hotels.length > 0,
      cta: "Add Property",
      action: onOpenCreate,
    },
    {
      id: "password",
      label: "Account Security Confirmed",
      done: !partnerProfile?.mustChangePassword,
      cta: "Review Security",
      action: () => onNavigate("account"),
    },
  ];
  const completedSteps = checklist.filter((c) => c.done).length;
  const showReadiness = completedSteps < checklist.length;

  const recentBookings = bookings.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Onboarding & Settlement Readiness Bar (hides cleanly when 100% complete) */}
      {showReadiness && (
        <section className="rounded-2xl bg-white border border-emerald-200/80 p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
                Partner Launch &amp; Payout Readiness
              </h2>
            </div>
            <Badge className="bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-50 tabular-nums">
              {completedSteps} of {checklist.length} Complete
            </Badge>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {checklist.map((step) => (
              <div
                key={step.id}
                className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                  step.done
                    ? "bg-emerald-50/40 border-emerald-200/70"
                    : "bg-amber-50/50 border-amber-200/80"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {step.done ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                  )}
                  <span
                    className={`text-xs font-semibold truncate ${
                      step.done ? "text-emerald-950" : "text-amber-950"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                {!step.done && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={step.action}
                    className="h-7 text-[11px] bg-white rounded-lg shrink-0"
                  >
                    {step.cta}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Asymmetric 12-Column Hospitality Performance Deck */}
      {loadingStats ? (
        <PortalOverviewSkeleton theme="partner" />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Hero Net Payout Ledger Card (7 cols) */}
          <div className="xl:col-span-7 rounded-2xl bg-[#081513] text-white border border-emerald-400/20 p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden shadow-lg">
            <div
              className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full opacity-20 blur-3xl"
              style={{
                background:
                  "radial-gradient(circle, #10b981, transparent 70%)",
              }}
            />

            <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-emerald-300/90 font-semibold flex items-center gap-1.5">
                  <DollarSign className="h-3.5 w-3.5" /> Your Net Payout Earnings
                </p>
                <p className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white mt-2 tabular-nums">
                  {formatPrice(netEarnings)}
                </p>
                <p className="text-xs text-emerald-100/70 mt-1.5">
                  Gross Booking Volume:{" "}
                  <span className="text-white font-semibold tabular-nums">
                    {formatPrice(grossRevenue)}
                  </span>{" "}
                  · Net after StayLux commission
                </p>
              </div>

              <Button
                size="sm"
                onClick={() => onNavigate("finance")}
                className="bg-emerald-400 hover:bg-emerald-300 text-neutral-950 font-bold rounded-xl gap-1.5 shrink-0"
              >
                <Landmark className="h-3.5 w-3.5" />
                Payout Ledger
              </Button>
            </div>

            {/* Visual Settlement Progress Bar */}
            <div className="relative z-10 mt-7 pt-5 border-t border-white/10 space-y-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="uppercase tracking-[0.16em] text-emerald-100/60 font-semibold">
                  Settlement Breakdown
                </span>
                {payoutOverdue > 0 ? (
                  <span className="text-red-300 font-semibold tabular-nums">
                    Overdue: {formatPrice(payoutOverdue)}
                  </span>
                ) : (
                  <span className="text-emerald-200/80 tabular-nums">
                    {paidPct}% settled to bank
                  </span>
                )}
              </div>

              <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden flex">
                {paidPct > 0 && (
                  <div
                    className="h-full bg-emerald-400 transition-all"
                    style={{ width: `${paidPct}%` }}
                    title={`Paid: ${formatPrice(payoutPaid)}`}
                  />
                )}
                {payablePct > 0 && (
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{ width: `${payablePct}%` }}
                    title={`Payable: ${formatPrice(payoutPayable)}`}
                  />
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 pt-1 text-xs">
                <div className="rounded-xl bg-white/[0.05] border border-white/10 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wider text-emerald-100/60">
                    Paid to Bank
                  </p>
                  <p className="font-bold text-emerald-300 tabular-nums mt-0.5">
                    {formatPrice(payoutPaid)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/[0.05] border border-white/10 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wider text-emerald-100/60">
                    Payable Now
                  </p>
                  <p className="font-bold text-amber-300 tabular-nums mt-0.5">
                    {formatPrice(payoutPayable)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/[0.05] border border-white/10 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wider text-emerald-100/60">
                    Bank Status
                  </p>
                  <p
                    className={`font-bold mt-0.5 ${
                      missingBankDetails ? "text-amber-300" : "text-emerald-300"
                    }`}
                  >
                    {missingBankDetails ? "Missing" : "Connected"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right 2x2 Operational Tiles (5 cols) */}
          <div className="xl:col-span-5 grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => onNavigate("bookings")}
              className="text-left rounded-2xl bg-white border border-neutral-200/90 p-5 hover:border-emerald-400 hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
                  Reservations
                </span>
                <div className="p-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/60">
                  <CalendarCheck2 className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-4">
                <p className="text-3xl font-bold text-neutral-950 tabular-nums">
                  {stats?.totalBookings ?? bookings.length}
                </p>
                <p className="text-[11px] text-neutral-500 mt-1">
                  {stats?.pendingConfirmCount || 0} pending Admin verify
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("properties")}
              className="text-left rounded-2xl bg-white border border-neutral-200/90 p-5 hover:border-emerald-400 hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
                  Properties
                </span>
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                  <Building2 className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-4">
                <p className="text-3xl font-bold text-neutral-950 tabular-nums">
                  {stats?.hotelsCount ?? hotels.length}
                </p>
                <p className="text-[11px] text-neutral-500 mt-1">
                  {pendingHotels.length > 0 ? (
                    <span className="text-amber-700 font-semibold">
                      {pendingHotels.length} pending verification
                    </span>
                  ) : (
                    `${liveHotels.length} live on StayLux`
                  )}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("availability")}
              className="text-left rounded-2xl bg-white border border-neutral-200/90 p-5 hover:border-emerald-400 hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
                  Room Inventory
                </span>
                <div className="p-2 rounded-xl bg-sky-50 text-sky-700 border border-sky-200/60">
                  <BedDouble className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-4">
                <p className="text-3xl font-bold text-neutral-950 tabular-nums">
                  {stats?.totalRooms ?? 0}
                </p>
                <p className="text-[11px] text-emerald-700 font-medium mt-1">
                  Update instantly →
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("bank")}
              className="text-left rounded-2xl bg-white border border-neutral-200/90 p-5 hover:border-emerald-400 hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
                  Payout Bank
                </span>
                <div
                  className={`p-2 rounded-xl border ${
                    missingBankDetails
                      ? "bg-amber-50 text-amber-700 border-amber-200/60"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200/60"
                  }`}
                >
                  {missingBankDetails ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                </div>
              </div>
              <div className="mt-4">
                <p className="text-lg font-bold text-neutral-950 truncate">
                  {missingBankDetails
                    ? "Action Needed"
                    : partnerProfile?.payoutBankDetails?.bankName || "Verified"}
                </p>
                <p className="text-[11px] text-neutral-500 mt-1 truncate">
                  {missingBankDetails
                    ? "Add bank to receive payouts"
                    : "Ready for net settlements"}
                </p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Bottom 2-Column Split: My Properties Portfolio + Recent Reservations */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Property Status Cards */}
        <section className="xl:col-span-7 rounded-2xl bg-white border border-neutral-200/90 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-neutral-950">
                Your Property Portfolio
              </h2>
              <p className="text-xs text-neutral-500">
                Property detail edits require Admin verification · Room
                availability updates apply immediately.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onNavigate("properties")}
              className="rounded-xl text-xs gap-1"
            >
              Manage All <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          {hotels.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/70 p-8 text-center space-y-3">
              <Building2 className="h-8 w-8 text-neutral-400 mx-auto" />
              <div>
                <p className="text-sm font-bold text-neutral-900">
                  No Properties Listed Yet
                </p>
                <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
                  Submit your first hotel property with room categories and
                  photos for StayLux Admin verification.
                </p>
              </div>
              <Button
                onClick={onOpenCreate}
                size="sm"
                className="bg-[#081513] hover:bg-neutral-900 text-white rounded-xl gap-1.5"
              >
                <Plus className="h-4 w-4" /> Submit First Property
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {hotels.slice(0, 4).map((hotel) => {
                const statusInfo =
                  APPROVAL_BADGE[hotel.approvalStatus || "approved"] ||
                  APPROVAL_BADGE.approved;
                const roomTotal = (hotel.roomTypes || []).reduce(
                  (sum, r) => sum + (Number(r.totalRooms) || 0),
                  0
                );

                return (
                  <div
                    key={hotel._id}
                    className="rounded-xl border border-neutral-200/80 p-3.5 hover:border-neutral-300 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={hotel.image || "/assets/hero/hero.jpg"}
                        alt={hotel.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/assets/hero/hero.jpg";
                        }}
                        className="h-14 w-20 rounded-xl object-cover bg-neutral-100 shrink-0 border border-neutral-200/70"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-neutral-950 truncate">
                            {hotel.name}
                          </p>
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusInfo.className}`}
                          >
                            {statusInfo.label}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-500 flex items-center gap-1 mt-1 truncate">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {hotel.location} ·{" "}
                          <span className="font-semibold text-neutral-700 tabular-nums">
                            {roomTotal} rooms
                          </span>{" "}
                          · From {formatPrice(hotel.price || 0)}/night
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onNavigate("availability")}
                        className="h-8 rounded-lg text-xs gap-1"
                      >
                        <CalendarRange className="h-3.5 w-3.5 text-emerald-600" />
                        Availability
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Reservations & Net Payouts Feed */}
        <section className="xl:col-span-5 rounded-2xl bg-white border border-neutral-200/90 overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-neutral-950">
                Recent Reservations
              </h2>
              <p className="text-xs text-neutral-500">
                Admin-verified stays &amp; your net payouts
              </p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onNavigate("bookings")}
              className="text-xs h-8 px-2.5"
            >
              View All →
            </Button>
          </div>

          {recentBookings.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500 flex-1 flex flex-col items-center justify-center gap-2">
              <CalendarCheck2 className="h-7 w-7 text-neutral-300" />
              <p>No reservations yet for your properties.</p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 flex-1">
              {recentBookings.map((b) => {
                const statusStyle =
                  BOOKING_BADGE[b.status] ||
                  "bg-neutral-100 text-neutral-700 border-neutral-200";
                const ref =
                  b.bookingRef ||
                  b.bookingReference ||
                  `#${String(b._id || "").slice(-6).toUpperCase()}`;
                const finalAmt = Number(b.finalAmount ?? b.payment) || 0;
                const commAmt = Number(b.commissionAmount) || 0;
                const netAmount =
                  Number(b.hotelNetAmount ?? finalAmt - commAmt) || 0;

                return (
                  <div
                    key={b._id}
                    className="px-5 py-3.5 hover:bg-neutral-50/70 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-neutral-900 truncate">
                          {b.hotelId?.name || b.hotelName || "Property Stay"}
                        </p>
                        <span className="text-[10px] font-mono text-neutral-400">
                          {ref}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                        {formatDateShort(b.arrivalDate || b.checkIn)} –{" "}
                        {formatDateShort(b.departureDate || b.checkOut)}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-emerald-700 tabular-nums">
                        {formatPrice(netAmount)}
                      </p>
                      <span
                        className={`inline-flex mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusStyle}`}
                      >
                        {String(b.status || "Pending").replace(/_/g, " ")}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {partnerProfile?.mustChangePassword && (
            <div className="px-5 py-3 bg-blue-50/70 border-t border-blue-200/70 flex items-center justify-between gap-2 text-[11px] text-blue-900">
              <span className="flex items-center gap-1.5 font-medium truncate">
                <KeyRound className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                Change One-Time Password in Security
              </span>
              <button
                type="button"
                onClick={() => onNavigate("account")}
                className="font-bold underline shrink-0"
              >
                Open
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default PartnerOverviewPanel;
