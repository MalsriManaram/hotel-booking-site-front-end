import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Percent, Save } from "lucide-react";
import {
  useGetAdminFinanceSummaryQuery,
  useUpdatePlatformCommissionSettingsMutation,
  useUpdateHotelCommissionRateMutation,
  useSettleSingleBookingCommissionMutation,
  useSettleHotelDueCommissionsMutation,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { KpiRowSkeleton, TableSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const COMM_BADGE = {
  Pending: "bg-amber-100 text-amber-800 border-amber-200",
  Due: "bg-purple-100 text-purple-800 border-purple-200",
  Paid: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Waived: "bg-neutral-200 text-neutral-700 border-neutral-300",
};

export default function AdminFinanceManager() {
  const { formatPrice } = useCurrency();
  const { data, isLoading } = useGetAdminFinanceSummaryQuery();

  const [updateDefaultRate, { isLoading: isSavingRate }] =
    useUpdatePlatformCommissionSettingsMutation();
  const [updateHotelRate] = useUpdateHotelCommissionRateMutation();
  const [settleSingle] = useSettleSingleBookingCommissionMutation();
  const [settleHotelDue] = useSettleHotelDueCommissionsMutation();

  const [defaultRateInput, setDefaultRateInput] = useState("10");

  useEffect(() => {
    if (data?.defaultCommissionRate !== undefined) {
      setDefaultRateInput(String(data.defaultCommissionRate));
    }
  }, [data?.defaultCommissionRate]);

  const handleSaveDefaultRate = async (e) => {
    e.preventDefault();
    try {
      const res = await updateDefaultRate({
        defaultCommissionRate: Number(defaultRateInput),
      }).unwrap();
      toast.success(res.message || "Platform commission rate updated");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update commission rate");
    }
  };

  const handleEditHotelRate = async (hotel) => {
    const val = window.prompt(
      `Enter custom commission % for "${hotel.hotelName}" (leave blank to use platform default ${data?.defaultCommissionRate}%):`,
      hotel.customCommissionRate != null ? String(hotel.customCommissionRate) : ""
    );
    if (val === null) return;
    try {
      const res = await updateHotelRate({
        hotelId: hotel.hotelId,
        commissionRate: val.trim() === "" ? null : Number(val),
      }).unwrap();
      toast.success(res.message || "Hotel commission rate updated");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update hotel rate");
    }
  };

  const handleSettleHotelDue = async (hotel) => {
    const ref = window.prompt(
      `Enter payment / bank transfer reference to settle ${formatPrice(
        hotel.commissionDue
      )} due from "${hotel.hotelName}":`,
      `BANK-${new Date().toISOString().slice(0, 10)}`
    );
    if (ref === null) return;
    try {
      const res = await settleHotelDue({
        hotelId: hotel.hotelId,
        settlementReference: ref,
      }).unwrap();
      toast.success(res.message || "Commissions settled!");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to settle due commissions");
    }
  };

  const handleSettleBooking = async (booking) => {
    const ref = window.prompt(
      `Payment / receipt reference for ${booking.bookingRef}:`,
      `REC-${booking.bookingRef}`
    );
    if (ref === null) return;
    try {
      await settleSingle({
        id: booking._id,
        commissionStatus: "Paid",
        settlementReference: ref,
      }).unwrap();
      toast.success(`Marked ${booking.bookingRef} commission as Paid`);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to mark paid");
    }
  };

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
      {/* KPI Cards + Global Commission Control */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-2xl">
          <CardContent className="p-5">
            <p className="text-xs uppercase font-semibold text-muted-foreground">
              Platform Commission Due
            </p>
            <p className="text-2xl font-bold mt-1 text-purple-700">
              {formatPrice(totals.commissionDue || 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Pending WhatsApp: {formatPrice(totals.commissionPending || 0)}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardContent className="p-5">
            <p className="text-xs uppercase font-semibold text-muted-foreground">
              Commission Collected
            </p>
            <p className="text-2xl font-bold mt-1 text-emerald-700">
              {formatPrice(totals.commissionCollected || 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Gross Booking Vol: {formatPrice(totals.grossVolume || 0)}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl sm:col-span-2">
          <CardContent className="p-5">
            <form
              onSubmit={handleSaveDefaultRate}
              className="flex flex-col sm:flex-row sm:items-end justify-between gap-3"
            >
              <div className="space-y-1 flex-1">
                <label className="text-xs uppercase font-semibold text-muted-foreground flex items-center gap-1">
                  <Percent className="h-3.5 w-3.5 text-amber-600" /> Global
                  Default Commission Rate (%)
                </label>
                <p className="text-xs text-muted-foreground">
                  Applied to all new bookings unless a hotel has a custom rate.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  step="0.5"
                  min={0}
                  max={50}
                  value={defaultRateInput}
                  onChange={(e) => setDefaultRateInput(e.target.value)}
                  className="w-24"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSavingRate}
                  className="gap-1.5"
                >
                  <Save className="h-3.5 w-3.5" /> Save %
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Per-Hotel Commission Ledger */}
      <Card className="rounded-2xl overflow-hidden">
        <CardContent className="p-5 space-y-3">
          <h3 className="font-bold text-base">
            Commission Balances by Hotel ({hotels.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-neutral-50 text-left">
                  <th className="p-2.5">Hotel</th>
                  <th className="p-2.5">Rate</th>
                  <th className="p-2.5">Bookings</th>
                  <th className="p-2.5">Gross Volume</th>
                  <th className="p-2.5">Due Now</th>
                  <th className="p-2.5">Collected</th>
                  <th className="p-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {hotels.map((h) => (
                  <tr key={h.hotelId} className="border-b last:border-0">
                    <td className="p-2.5">
                      <div className="font-bold">{h.hotelName}</div>
                      <div className="text-muted-foreground">{h.location}</div>
                    </td>
                    <td className="p-2.5">
                      <Badge variant="outline">
                        {h.effectiveCommissionRate}%
                        {h.customCommissionRate != null ? " (Custom)" : ""}
                      </Badge>
                    </td>
                    <td className="p-2.5">{h.bookingsCount}</td>
                    <td className="p-2.5 font-semibold">
                      {formatPrice(h.grossVolume)}
                    </td>
                    <td className="p-2.5 font-semibold text-purple-700">
                      {formatPrice(h.commissionDue)}
                    </td>
                    <td className="p-2.5 font-semibold text-emerald-700">
                      {formatPrice(h.commissionCollected)}
                    </td>
                    <td className="p-2.5 text-right space-x-2 whitespace-nowrap">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditHotelRate(h)}
                        className="h-7 text-xs"
                      >
                        Set Rate
                      </Button>
                      {h.commissionDue > 0 && (
                        <Button
                          size="sm"
                          onClick={() => handleSettleHotelDue(h)}
                          className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Settle Due
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Per-Booking Settlement Ledger */}
      <Card className="rounded-2xl overflow-hidden">
        <CardContent className="p-5 space-y-3">
          <h3 className="font-bold text-base">
            Recent Booking Commissions ({ledger.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-neutral-50 text-left">
                  <th className="p-2.5">Booking Ref</th>
                  <th className="p-2.5">Hotel &amp; Guest</th>
                  <th className="p-2.5">Total</th>
                  <th className="p-2.5">Cut (%)</th>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((row) => (
                  <tr key={row._id} className="border-b last:border-0">
                    <td className="p-2.5 font-mono font-semibold">
                      {row.bookingRef}
                    </td>
                    <td className="p-2.5">
                      <div className="font-semibold">{row.hotelName}</div>
                      <div className="text-muted-foreground">
                        {row.guestName} • {row.status.replace(/_/g, " ")}
                      </div>
                    </td>
                    <td className="p-2.5 font-semibold">
                      {formatPrice(row.finalAmount)}
                    </td>
                    <td className="p-2.5 text-purple-700 font-semibold">
                      {formatPrice(row.commissionAmount)} ({row.commissionRate}%)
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
                        <div className="text-[10px] text-muted-foreground">
                          {row.settlementReference}
                        </div>
                      )}
                    </td>
                    <td className="p-2.5 text-right">
                      {row.commissionStatus === "Due" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSettleBooking(row)}
                          className="h-7 text-xs"
                        >
                          Mark Paid
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
