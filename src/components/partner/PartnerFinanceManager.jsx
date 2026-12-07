import { useGetPartnerFinanceSummaryQuery } from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { KpiRowSkeleton, TableSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const COMM_BADGE = {
  Pending: "bg-amber-100 text-amber-800 border-amber-200",
  Due: "bg-purple-100 text-purple-800 border-purple-200",
  Paid: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Waived: "bg-neutral-200 text-neutral-700 border-neutral-300",
};

export default function PartnerFinanceManager() {
  const { formatPrice } = useCurrency();
  const { data, isLoading } = useGetPartnerFinanceSummaryQuery();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <KpiRowSkeleton count={4} />
        <TableSkeleton rows={5} columns={6} />
      </div>
    );
  }

  const totals = data?.totals || {};
  const hotels = data?.hotels || [];
  const ledger = data?.ledger || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-2xl">
          <CardContent className="p-5">
            <p className="text-xs uppercase font-semibold text-muted-foreground">
              Gross Guest Bookings
            </p>
            <p className="text-2xl font-bold mt-1">
              {formatPrice(totals.grossRevenue || 0)}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardContent className="p-5">
            <p className="text-xs uppercase font-semibold text-muted-foreground">
              Your Net Hotel Earnings
            </p>
            <p className="text-2xl font-bold mt-1 text-emerald-700">
              {formatPrice(totals.netHotelEarnings || 0)}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardContent className="p-5">
            <p className="text-xs uppercase font-semibold text-muted-foreground">
              Commission Due to StayLux
            </p>
            <p className="text-2xl font-bold mt-1 text-purple-700">
              {formatPrice(totals.commissionDue || 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Pending confirm: {formatPrice(totals.commissionPending || 0)}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardContent className="p-5">
            <p className="text-xs uppercase font-semibold text-muted-foreground">
              Commission Settled (Paid)
            </p>
            <p className="text-2xl font-bold mt-1">
              {formatPrice(totals.commissionPaid || 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Default platform rate: {data?.defaultCommissionRate ?? 10}%
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Per-Property Commission Summary */}
      {hotels.length > 0 && (
        <Card className="rounded-2xl">
          <CardContent className="p-5 space-y-3">
            <h3 className="font-bold text-base">Commission Rate by Property</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {hotels.map((h) => (
                <div
                  key={h.hotelId}
                  className="border rounded-xl p-3.5 space-y-1 text-xs bg-neutral-50/70"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm truncate">
                      {h.hotelName}
                    </span>
                    <Badge variant="outline">
                      {h.effectiveCommissionRate}% cut
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">{h.location}</p>
                  <p className="pt-1">
                    Gross: <strong>{formatPrice(h.grossRevenue)}</strong> • Due:{" "}
                    <strong className="text-purple-700">
                      {formatPrice(h.commissionDue)}
                    </strong>{" "}
                    • Paid:{" "}
                    <strong className="text-emerald-700">
                      {formatPrice(h.commissionPaid)}
                    </strong>
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Per-Booking Statement Table */}
      <Card className="rounded-2xl overflow-hidden">
        <CardContent className="p-5 space-y-3">
          <h3 className="font-bold text-base">
            Itemized Commission Ledger ({ledger.length})
          </h3>
          {ledger.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">
              No bookings recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b bg-neutral-50 text-left">
                    <th className="p-2.5">Ref / Property</th>
                    <th className="p-2.5">Guest &amp; Stay</th>
                    <th className="p-2.5">Guest Paid</th>
                    <th className="p-2.5">StayLux Cut</th>
                    <th className="p-2.5">Hotel Net</th>
                    <th className="p-2.5">Settlement</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((row) => (
                    <tr key={row._id} className="border-b last:border-0">
                      <td className="p-2.5">
                        <div className="font-mono font-semibold">
                          {row.bookingRef}
                        </div>
                        <div className="text-muted-foreground">
                          {row.hotelName}
                        </div>
                      </td>
                      <td className="p-2.5">
                        <div className="font-medium">{row.guestName}</div>
                        <div className="text-muted-foreground">
                          {row.roomsCount} × {row.roomName} (
                          {new Date(row.arrivalDate).toLocaleDateString()})
                        </div>
                      </td>
                      <td className="p-2.5 font-semibold">
                        {formatPrice(row.finalAmount)}
                      </td>
                      <td className="p-2.5 text-purple-700 font-semibold">
                        {formatPrice(row.commissionAmount)} ({row.commissionRate}
                        %)
                      </td>
                      <td className="p-2.5 text-emerald-700 font-semibold">
                        {formatPrice(row.hotelNetAmount)}
                      </td>
                      <td className="p-2.5">
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${
                            COMM_BADGE[row.commissionStatus] || ""
                          }`}
                        >
                          {row.commissionStatus}
                        </Badge>
                        {row.settlementReference && (
                          <div className="text-[10px] text-muted-foreground mt-0.5">
                            Ref: {row.settlementReference}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
