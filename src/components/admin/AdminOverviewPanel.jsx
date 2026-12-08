import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  DollarSign,
  Landmark,
  Mail,
  ShieldAlert,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { useCurrency } from "@/lib/currency";
import { PortalOverviewSkeleton } from "@/components/common/skeletons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const STATUS_STYLE = {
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

const AdminOverviewPanel = ({
  stats,
  loadingStats,
  hotels = [],
  bookings = [],
  contacts = [],
  onNavigate,
}) => {
  const { formatPrice } = useCurrency();

  const totalBookingsCount = stats?.totalBookings ?? bookings.length;
  const pendingBankCount =
    stats?.pendingBankVerifyCount ?? stats?.whatsappPendingCount ?? 0;
  const pendingHotelsCount =
    stats?.pendingHotelsCount ??
    hotels.filter((h) => h.approvalStatus === "pending").length;
  const pendingPartnerApps = stats?.pendingPartnerAppsCount ?? 0;
  const overduePayouts = stats?.overduePayoutCount ?? 0;
  const pendingRefunds = stats?.pendingRefundCount ?? 0;
  const unreadContacts =
    stats?.unreadContactsCount ??
    contacts.filter((c) => c.status === "unread" || !c.isRead).length;

  // Compute live booking pipeline distribution
  const pipeline = bookings.reduce(
    (acc, b) => {
      if (["Pending_Payment", "Pending_Confirmation"].includes(b.status)) {
        acc.pending += 1;
      } else if (["Confirmed", "Checked_In", "Ongoing"].includes(b.status)) {
        acc.active += 1;
      } else if (b.status === "Completed") {
        acc.completed += 1;
      } else {
        acc.closed += 1;
      }
      return acc;
    },
    { active: 0, pending: 0, completed: 0, closed: 0 }
  );
  const pipelineTotal = Math.max(
    1,
    pipeline.active + pipeline.pending + pipeline.completed + pipeline.closed
  );

  const confirmedCount = Math.max(1, pipeline.active + pipeline.completed);
  const avgBookingValue =
    (stats?.totalRevenue || 0) > 0
      ? Math.round((stats.totalRevenue || 0) / confirmedCount)
      : 0;

  const approvedHotels = hotels.filter(
    (h) => !h.approvalStatus || h.approvalStatus === "approved"
  );
  const pendingHotels = hotels.filter((h) => h.approvalStatus === "pending");
  const rejectedHotels = hotels.filter(
    (h) => h.approvalStatus === "rejected" || h.approvalStatus === "suspended"
  );

  const triageItems = [
    pendingBankCount > 0 && {
      id: "bank-verify",
      label: "Bank Transfers to Verify",
      count: pendingBankCount,
      tone: "amber",
      tab: "bookings",
      icon: Clock,
      hint: "Review transfer proofs & confirm rooms",
    },
    pendingHotelsCount > 0 && {
      id: "pending-hotels",
      label: "Properties Awaiting Verification",
      count: pendingHotelsCount,
      tone: "amber",
      tab: "hotels",
      icon: Building2,
      hint: "Approve new or edited hotel listings",
    },
    pendingPartnerApps > 0 && {
      id: "pending-partners",
      label: "Partner Acceptance Forms",
      count: pendingPartnerApps,
      tone: "amber",
      tab: "partners",
      icon: Users,
      hint: "Review & send welcome email",
    },
    overduePayouts > 0 && {
      id: "overdue-payouts",
      label: "Overdue Hotel Payouts",
      count: overduePayouts,
      tone: "red",
      tab: "finance",
      icon: ShieldAlert,
      hint: "Immediate settlement required",
    },
    pendingRefunds > 0 && {
      id: "pending-refunds",
      label: "Guest Refunds Due",
      count: pendingRefunds,
      tone: "red",
      tab: "bookings",
      icon: AlertTriangle,
      hint: "Process eligible cancellation refunds",
    },
    unreadContacts > 0 && {
      id: "unread-contacts",
      label: "Unread Guest Inquiries",
      count: unreadContacts,
      tone: "blue",
      tab: "contacts",
      icon: Mail,
      hint: "Reply from Inquiries desk",
    },
  ].filter(Boolean);

  const recentBookings = bookings.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Asymmetric 12-Column Executive Deck */}
      {loadingStats ? (
        <PortalOverviewSkeleton theme="admin" />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Hero Financial Ledger Card (7 cols) */}
          <div className="xl:col-span-7 rounded-2xl bg-[#0B0C10] text-white border border-amber-400/20 p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden shadow-lg">
            <div
              className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full opacity-20 blur-3xl"
              style={{ background: "radial-gradient(circle, #eab308, transparent 70%)" }}
            />

            <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-amber-300/90 font-semibold flex items-center gap-1.5">
                  <DollarSign className="h-3.5 w-3.5" /> Confirmed Platform Revenue
                </p>
                <p className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white mt-2 tabular-nums">
                  {formatPrice(stats?.totalRevenue || 0)}
                </p>
                <p className="text-xs text-neutral-400 mt-1.5">
                  Avg confirmed booking value:{" "}
                  <span className="text-neutral-200 font-semibold tabular-nums">
                    {formatPrice(avgBookingValue)}
                  </span>{" "}
                  · Merchant-of-Record Bank Transfer Desk
                </p>
              </div>

              <Button
                size="sm"
                onClick={() => onNavigate("finance")}
                className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold rounded-xl gap-1.5 shrink-0"
              >
                <Landmark className="h-3.5 w-3.5" />
                Hotel Payouts
              </Button>
            </div>

            {/* Live Booking Pipeline Distribution Bar */}
            <div className="relative z-10 mt-7 pt-5 border-t border-white/10 space-y-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="uppercase tracking-[0.16em] text-neutral-400 font-semibold">
                  Reservation Pipeline ({totalBookingsCount})
                </span>
                <span className="text-neutral-400 tabular-nums">
                  {pipeline.active} active · {pipeline.pending} pending verify
                </span>
              </div>

              <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden flex">
                {pipeline.active > 0 && (
                  <div
                    className="h-full bg-emerald-400 transition-all"
                    style={{ width: `${(pipeline.active / pipelineTotal) * 100}%` }}
                    title={`Active / Confirmed: ${pipeline.active}`}
                  />
                )}
                {pipeline.pending > 0 && (
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{ width: `${(pipeline.pending / pipelineTotal) * 100}%` }}
                    title={`Pending Bank Verification: ${pipeline.pending}`}
                  />
                )}
                {pipeline.completed > 0 && (
                  <div
                    className="h-full bg-sky-400 transition-all"
                    style={{ width: `${(pipeline.completed / pipelineTotal) * 100}%` }}
                    title={`Completed: ${pipeline.completed}`}
                  />
                )}
                {pipeline.closed > 0 && (
                  <div
                    className="h-full bg-neutral-500 transition-all"
                    style={{ width: `${(pipeline.closed / pipelineTotal) * 100}%` }}
                    title={`Canceled / Expired: ${pipeline.closed}`}
                  />
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px] text-neutral-300">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span>Active</span>
                  <strong className="ml-auto tabular-nums text-white">{pipeline.active}</strong>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  <span>Pending</span>
                  <strong className="ml-auto tabular-nums text-white">{pipeline.pending}</strong>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-sky-400" />
                  <span>Completed</span>
                  <strong className="ml-auto tabular-nums text-white">{pipeline.completed}</strong>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-neutral-500" />
                  <span>Closed</span>
                  <strong className="ml-auto tabular-nums text-white">{pipeline.closed}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Right 2x2 Operational Telemetry Tiles (5 cols) */}
          <div className="xl:col-span-5 grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => onNavigate("bookings")}
              className="text-left rounded-2xl bg-white border border-neutral-200/90 p-5 hover:border-neutral-400 hover:shadow-sm transition-all flex flex-col justify-between"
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
                  {totalBookingsCount}
                </p>
                <p className="text-[11px] text-neutral-500 mt-1">
                  {pendingBankCount > 0 ? (
                    <span className="text-amber-700 font-semibold">
                      {pendingBankCount} awaiting verify
                    </span>
                  ) : (
                    "All verifications clear"
                  )}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("hotels")}
              className="text-left rounded-2xl bg-white border border-neutral-200/90 p-5 hover:border-neutral-400 hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
                  Properties
                </span>
                <div className="p-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200/60">
                  <Building2 className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-4">
                <p className="text-3xl font-bold text-neutral-950 tabular-nums">
                  {stats?.hotelsCount ?? hotels.length}
                </p>
                <p className="text-[11px] text-neutral-500 mt-1">
                  {pendingHotelsCount > 0 ? (
                    <span className="text-amber-700 font-semibold">
                      {pendingHotelsCount} pending review
                    </span>
                  ) : (
                    `${approvedHotels.length} live on StayLux`
                  )}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("partners")}
              className="text-left rounded-2xl bg-white border border-neutral-200/90 p-5 hover:border-neutral-400 hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
                  Partner Desk
                </span>
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-4">
                <p className="text-3xl font-bold text-neutral-950 tabular-nums">
                  {pendingPartnerApps}
                </p>
                <p className="text-[11px] text-neutral-500 mt-1">
                  {pendingPartnerApps > 0
                    ? "Acceptance forms pending"
                    : "No pending partner apps"}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("contacts")}
              className="text-left rounded-2xl bg-white border border-neutral-200/90 p-5 hover:border-neutral-400 hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
                  Inquiries
                </span>
                <div className="p-2 rounded-xl bg-violet-50 text-violet-700 border border-violet-200/60">
                  <Mail className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-4">
                <p className="text-3xl font-bold text-neutral-950 tabular-nums">
                  {unreadContacts}
                </p>
                <p className="text-[11px] text-neutral-500 mt-1">
                  of {contacts.length} total messages
                </p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Priority Action Triage Queue */}
      <section className="rounded-2xl bg-white border border-neutral-200/90 p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-bold text-neutral-950 uppercase tracking-wider">
              Priority Operations Triage
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Click any operational alert below to jump directly to its queue.
            </p>
          </div>
          {triageItems.length === 0 && (
            <Badge className="bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-50 gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> All Queues Clear
            </Badge>
          )}
        </div>

        {triageItems.length === 0 ? (
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 px-4 py-3.5 flex items-center gap-3 text-xs text-emerald-950">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              No pending bank verifications, property approvals, partner
              applications, or overdue payouts right now.
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {triageItems.map((item) => {
              const Icon = item.icon;
              const palette =
                item.tone === "red"
                  ? "border-red-200 bg-red-50/60 hover:bg-red-50 text-red-950"
                  : item.tone === "blue"
                  ? "border-blue-200 bg-blue-50/60 hover:bg-blue-50 text-blue-950"
                  : "border-amber-200 bg-amber-50/60 hover:bg-amber-50 text-amber-950";
              const countBg =
                item.tone === "red"
                  ? "bg-red-600 text-white"
                  : item.tone === "blue"
                  ? "bg-blue-600 text-white"
                  : "bg-amber-500 text-neutral-950";

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.tab)}
                  className={`text-left rounded-xl border p-3.5 transition-colors flex items-start justify-between gap-3 ${palette}`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0 mt-0.5 opacity-80" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{item.label}</p>
                      <p className="text-[11px] opacity-80 mt-0.5 truncate">
                        {item.hint}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-lg text-xs font-bold tabular-nums ${countBg}`}
                  >
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom 2-Column Split: Recent Reservations Ledger + Portfolio Health */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Recent Reservations Ledger */}
        <section className="xl:col-span-7 rounded-2xl bg-white border border-neutral-200/90 overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-neutral-950">
                Recent Reservations
              </h2>
              <p className="text-xs text-neutral-500">
                Latest guest bookings across all partner properties
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onNavigate("bookings")}
              className="rounded-xl text-xs gap-1"
            >
              Manage All <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          {recentBookings.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500">
              No reservations recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-100 bg-neutral-50/70 text-[10px] uppercase tracking-wider text-neutral-500 font-semibold">
                    <th className="px-5 py-3">Property &amp; Ref</th>
                    <th className="px-4 py-3">Stay</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-xs">
                  {recentBookings.map((b) => {
                    const hotelName =
                      b.hotelId?.name || b.hotelName || "StayLux Property";
                    const ref =
                      b.bookingRef ||
                      b.bookingReference ||
                      `#${String(b._id || "").slice(-6).toUpperCase()}`;
                    const statusStyle =
                      STATUS_STYLE[b.status] ||
                      "bg-neutral-100 text-neutral-700 border-neutral-200";
                    const finalAmt = Number(b.finalAmount ?? b.payment ?? b.totalPrice) || 0;

                    return (
                      <tr
                        key={b._id}
                        className="hover:bg-neutral-50/70 transition-colors"
                      >
                        <td className="px-5 py-3">
                          <p className="font-semibold text-neutral-900 truncate max-w-[200px]">
                            {hotelName}
                          </p>
                          <p className="text-[11px] text-neutral-500 font-mono">
                            {ref}
                            {b.firstName ? ` · ${b.firstName} ${b.lastName || ""}` : ""}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-neutral-600 whitespace-nowrap tabular-nums">
                          {formatDateShort(b.arrivalDate || b.checkIn)} –{" "}
                          {formatDateShort(b.departureDate || b.checkOut)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${statusStyle}`}
                          >
                            {String(b.status || "Pending").replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right font-bold text-neutral-950 tabular-nums whitespace-nowrap">
                          {formatPrice(finalAmt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Property Portfolio Health & Quick Admin Actions */}
        <section className="xl:col-span-5 flex flex-col gap-5">
          <div className="rounded-2xl bg-white border border-neutral-200/90 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-neutral-950">
                  Property Verification Health
                </h2>
                <p className="text-xs text-neutral-500">
                  Live listing visibility across StayLux
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onNavigate("hotels")}
                className="text-xs h-8 px-2.5"
              >
                Open Properties →
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-3">
                <p className="text-xl font-bold text-emerald-800 tabular-nums">
                  {approvedHotels.length}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 mt-0.5">
                  Live
                </p>
              </div>
              <div className="rounded-xl bg-amber-50/70 border border-amber-200/70 p-3">
                <p className="text-xl font-bold text-amber-800 tabular-nums">
                  {pendingHotels.length}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 mt-0.5">
                  Pending
                </p>
              </div>
              <div className="rounded-xl bg-neutral-100 border border-neutral-200 p-3">
                <p className="text-xl font-bold text-neutral-700 tabular-nums">
                  {rejectedHotels.length}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mt-0.5">
                  Paused
                </p>
              </div>
            </div>

            {pendingHotels.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-semibold text-amber-800">
                  Awaiting Your Verification:
                </p>
                {pendingHotels.slice(0, 3).map((h) => (
                  <div
                    key={h._id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/40 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-neutral-900 truncate">
                        {h.name}
                      </p>
                      <p className="text-[11px] text-neutral-500 truncate">
                        {h.location}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onNavigate("hotels")}
                      className="h-7 text-[11px] rounded-lg bg-white shrink-0"
                    >
                      Review
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-neutral-200/90 p-5 space-y-3">
            <h2 className="text-sm font-bold text-neutral-950">
              Quick Admin Actions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                variant="outline"
                onClick={() => onNavigate("partners")}
                className="justify-start gap-2 rounded-xl h-10 text-xs font-semibold"
              >
                <UserPlus className="h-4 w-4 text-amber-600" />
                Add Partner Manually
              </Button>
              <Button
                variant="outline"
                onClick={() => onNavigate("finance")}
                className="justify-start gap-2 rounded-xl h-10 text-xs font-semibold"
              >
                <Landmark className="h-4 w-4 text-emerald-600" />
                Settle Hotel Payouts
              </Button>
              <Button
                variant="outline"
                onClick={() => onNavigate("pages")}
                className="justify-start gap-2 rounded-xl h-10 text-xs font-semibold"
              >
                <Sparkles className="h-4 w-4 text-blue-600" />
                Pages &amp; Exchange Rates
              </Button>
              <Button
                variant="outline"
                onClick={() => onNavigate("offers")}
                className="justify-start gap-2 rounded-xl h-10 text-xs font-semibold"
              >
                <Building2 className="h-4 w-4 text-violet-600" />
                Manage Offers &amp; Promos
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default AdminOverviewPanel;
