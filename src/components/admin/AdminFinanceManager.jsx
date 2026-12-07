import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Percent,
  Save,
} from "lucide-react";
import {
  useGetAdminFinanceSummaryQuery,
  useUpdatePlatformCommissionSettingsMutation,
  useUpdateAdminBankAndPayoutSettingsMutation,
  useUpdateHotelCommissionRateMutation,
  useSettleSingleBookingCommissionMutation,
  useSettleHotelDueCommissionsMutation,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { KpiRowSkeleton, TableSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const PAYOUT_BADGE = {
  Pending_Payment: "bg-neutral-100 text-neutral-700 border-neutral-200",
  Escrow_Held: "bg-blue-100 text-blue-800 border-blue-200",
  Payable: "bg-amber-100 text-amber-900 border-amber-300",
  Overdue: "bg-red-100 text-red-800 border-red-300 font-bold",
  Paid_To_Hotel: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Voided: "bg-neutral-200 text-neutral-600 border-neutral-300",
};

export default function AdminFinanceManager() {
  const { formatPrice } = useCurrency();
  const { data, isLoading, isError, refetch } = useGetAdminFinanceSummaryQuery();

  const [updateDefaultRate, { isLoading: isSavingRate }] =
    useUpdatePlatformCommissionSettingsMutation();
  const [updateBankSettings, { isLoading: isSavingBank }] =
    useUpdateAdminBankAndPayoutSettingsMutation();
  const [updateHotelRate] = useUpdateHotelCommissionRateMutation();
  const [settleSingle] = useSettleSingleBookingCommissionMutation();
  const [settleHotelDue] = useSettleHotelDueCommissionsMutation();

  const [defaultRateInput, setDefaultRateInput] = useState("10");
  const [bankForm, setBankForm] = useState({
    bankName: "",
    branchName: "",
    accountName: "StayLux Hospitality",
    accountNumber: "",
    swiftCode: "",
    instructions: "",
    paymentHoldHours: "12",
    freeCancellationDays: "7",
    payoutReleaseRule: "after_cancel_cutoff",
    payoutGraceDays: "3",
  });

  useEffect(() => {
    if (!data) return;
    if (data.defaultCommissionRate !== undefined) {
      setDefaultRateInput(String(data.defaultCommissionRate));
    }
    setBankForm({
      bankName: data.bankDetails?.bankName || "",
      branchName: data.bankDetails?.branchName || "",
      accountName: data.bankDetails?.accountName || "StayLux Hospitality",
      accountNumber: data.bankDetails?.accountNumber || "",
      swiftCode: data.bankDetails?.swiftCode || "",
      instructions: data.bankDetails?.instructions || "",
      paymentHoldHours: String(data.paymentHoldHours ?? 12),
      freeCancellationDays: String(data.freeCancellationDays ?? 7),
      payoutReleaseRule: data.payoutReleaseRule || "after_cancel_cutoff",
      payoutGraceDays: String(data.payoutGraceDays ?? 3),
    });
  }, [data]);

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

  const handleSaveBankSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await updateBankSettings({
        bankDetails: {
          bankName: bankForm.bankName,
          branchName: bankForm.branchName,
          accountName: bankForm.accountName,
          accountNumber: bankForm.accountNumber,
          swiftCode: bankForm.swiftCode,
          instructions: bankForm.instructions,
        },
        paymentHoldHours: Number(bankForm.paymentHoldHours),
        freeCancellationDays: Number(bankForm.freeCancellationDays),
        payoutReleaseRule: bankForm.payoutReleaseRule,
        payoutGraceDays: Number(bankForm.payoutGraceDays),
      }).unwrap();
      toast.success(res.message || "Bank & payout policy settings saved");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save bank settings");
    }
  };

  const handleEditHotelRate = async (hotel) => {
    const val = window.prompt(
      `Enter custom website commission % for "${hotel.hotelName}" (leave blank to use default ${data?.defaultCommissionRate}%):`,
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

  const handleSettleHotelPayouts = async (hotel) => {
    const owed = (hotel.payoutPayable || 0) + (hotel.payoutOverdue || 0);
    const ref = window.prompt(
      `Enter bank transfer reference for paying ${formatPrice(owed)} net payout to "${hotel.hotelName}":`,
      `PAYOUT-${new Date().toISOString().slice(0, 10)}`
    );
    if (ref === null) return;
    try {
      const res = await settleHotelDue({
        hotelId: hotel.hotelId,
        payoutReference: ref,
      }).unwrap();
      toast.success(res.message || "Hotel payouts marked transferred!");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to settle hotel payouts");
    }
  };

  const handleSettleSingleBooking = async (row) => {
    const ref = window.prompt(
      `Enter bank transfer reference for paying ${formatPrice(
        row.hotelNetAmount
      )} net payout to ${row.hotelName} (${row.bookingRef}):`,
      `PAYOUT-${row.bookingRef}`
    );
    if (ref === null) return;
    try {
      await settleSingle({
        id: row._id,
        payoutStatus: "Paid_To_Hotel",
        payoutReference: ref,
      }).unwrap();
      toast.success(`Marked ${row.bookingRef} hotel payout as transferred`);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to mark payout sent");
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
      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-red-900">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            Could not load finance summary from the server.
          </span>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-2xl">
          <CardContent className="p-5">
            <p className="text-xs uppercase font-semibold text-muted-foreground">
              Bank Transfers Collected
            </p>
            <p className="text-2xl font-bold mt-1">
              {formatPrice(totals.grossCollected || 0)}
            </p>
            <p className="text-[11px] text-emerald-700 font-semibold">
              Website Cut Retained:{" "}
              {formatPrice(totals.platformCommissionRetained || 0)}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardContent className="p-5">
            <p className="text-xs uppercase font-semibold text-muted-foreground">
              Hotel Payouts Due Now
            </p>
            <p className="text-2xl font-bold mt-1 text-amber-700">
              {formatPrice(
                (totals.payoutPayable || 0) + (totals.payoutOverdue || 0)
              )}
            </p>
            <p className="text-[11px] text-muted-foreground">
              In Escrow (7d window): {formatPrice(totals.payoutEscrowHeld || 0)}
            </p>
          </CardContent>
        </Card>

        <Card
          className={`rounded-2xl ${
            (totals.payoutOverdue || 0) > 0
              ? "border-red-300 bg-red-50/40"
              : ""
          }`}
        >
          <CardContent className="p-5">
            <p className="text-xs uppercase font-semibold text-muted-foreground flex items-center gap-1">
              {(totals.payoutOverdue || 0) > 0 && (
                <AlertTriangle className="h-3.5 w-3.5 text-red-600" />
              )}
              Overdue Hotel Payouts
            </p>
            <p
              className={`text-2xl font-bold mt-1 ${
                (totals.payoutOverdue || 0) > 0
                  ? "text-red-700"
                  : "text-neutral-900"
              }`}
            >
              {formatPrice(totals.payoutOverdue || 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Transferred to Hotels:{" "}
              {formatPrice(totals.payoutPaidToHotels || 0)}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardContent className="p-5">
            <p className="text-xs uppercase font-semibold text-muted-foreground">
              Pending Guest Refunds
            </p>
            <p className="text-2xl font-bold mt-1 text-blue-700">
              {formatPrice(totals.pendingRefundsTotal || 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Default Website Cut: <strong>{data?.defaultCommissionRate ?? 10}%</strong>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* StayLux Official Bank Account & Payout Schedule Settings */}
      <Card className="rounded-2xl bg-white">
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-amber-600 shrink-0" />
              <div>
                <h3 className="font-bold text-base">
                  StayLux Official Bank Transfer Account &amp; Policy Settings
                </h3>
                <p className="text-xs text-muted-foreground">
                  Shown to guests immediately after placing a booking. Controls
                  the unpaid hold expiry, refund window, website cut %, and
                  hotel payout SLA due dates.
                </p>
              </div>
            </div>
            <form
              onSubmit={handleSaveDefaultRate}
              className="flex items-center gap-2 shrink-0 bg-neutral-50 border rounded-xl px-3 py-2"
            >
              <Percent className="h-4 w-4 text-amber-600 shrink-0" />
              <span className="text-xs font-semibold whitespace-nowrap">
                Default Cut %:
              </span>
              <Input
                type="number"
                step="0.5"
                min={0}
                max={50}
                value={defaultRateInput}
                onChange={(e) => setDefaultRateInput(e.target.value)}
                className="h-8 w-20 text-xs bg-white"
              />
              <Button
                type="submit"
                size="sm"
                disabled={isSavingRate}
                className="h-8 text-xs px-3"
              >
                Save %
              </Button>
            </form>
          </div>

          <form onSubmit={handleSaveBankSettings} className="space-y-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Bank Name
                </label>
                <Input
                  value={bankForm.bankName}
                  onChange={(e) =>
                    setBankForm((p) => ({ ...p, bankName: e.target.value }))
                  }
                  placeholder="e.g. Commercial Bank of Ceylon"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Branch Name
                </label>
                <Input
                  value={bankForm.branchName}
                  onChange={(e) =>
                    setBankForm((p) => ({ ...p, branchName: e.target.value }))
                  }
                  placeholder="e.g. Colombo 03"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Account Holder Name
                </label>
                <Input
                  value={bankForm.accountName}
                  onChange={(e) =>
                    setBankForm((p) => ({ ...p, accountName: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Account Number
                </label>
                <Input
                  value={bankForm.accountNumber}
                  onChange={(e) =>
                    setBankForm((p) => ({
                      ...p,
                      accountNumber: e.target.value,
                    }))
                  }
                  placeholder="e.g. 1000-4567-8901"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  SWIFT / BIC Code (Optional)
                </label>
                <Input
                  value={bankForm.swiftCode}
                  onChange={(e) =>
                    setBankForm((p) => ({ ...p, swiftCode: e.target.value }))
                  }
                  placeholder="e.g. CCEYLKLX"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Unpaid Hold Expiry (Hours)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={168}
                  value={bankForm.paymentHoldHours}
                  onChange={(e) =>
                    setBankForm((p) => ({
                      ...p,
                      paymentHoldHours: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Free Refund Window (Days Before Arrival)
                </label>
                <Input
                  type="number"
                  min={0}
                  max={60}
                  value={bankForm.freeCancellationDays}
                  onChange={(e) =>
                    setBankForm((p) => ({
                      ...p,
                      freeCancellationDays: e.target.value,
                    }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Hotel Payout Release Milestone
                </label>
                <Select
                  value={bankForm.payoutReleaseRule}
                  onValueChange={(v) =>
                    setBankForm((p) => ({ ...p, payoutReleaseRule: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="after_cancel_cutoff">
                      After Guest Cancel Cutoff (6d pre-arrival)
                    </SelectItem>
                    <SelectItem value="after_checkin">
                      1 Day After Guest Check-In
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Admin Payout Grace Period (Days)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={bankForm.payoutGraceDays}
                  onChange={(e) =>
                    setBankForm((p) => ({
                      ...p,
                      payoutGraceDays: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">
                Guest Bank Transfer Instructions
              </label>
              <Textarea
                rows={2}
                value={bankForm.instructions}
                onChange={(e) =>
                  setBankForm((p) => ({ ...p, instructions: e.target.value }))
                }
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={isSavingBank}
                className="bg-neutral-950 hover:bg-neutral-800 text-white gap-1.5"
              >
                <Save className="h-4 w-4" />
                {isSavingBank ? "Saving..." : "Save Bank & Payout Settings"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Per-Hotel Net Payouts Table */}
      <Card className="rounded-2xl overflow-hidden">
        <CardContent className="p-5 space-y-3">
          <h3 className="font-bold text-base">
            Hotel Partner Net Payout Balances ({hotels.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-neutral-50 text-left">
                  <th className="p-2.5">Hotel &amp; Payout Bank</th>
                  <th className="p-2.5">Cut %</th>
                  <th className="p-2.5">Escrow</th>
                  <th className="p-2.5">Payable Now</th>
                  <th className="p-2.5">Overdue</th>
                  <th className="p-2.5">Paid to Hotel</th>
                  <th className="p-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {hotels.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="p-6 text-center text-muted-foreground"
                    >
                      No hotels found yet.
                    </td>
                  </tr>
                ) : (
                  hotels.map((h) => {
                    const totalOwedNow =
                      (h.payoutPayable || 0) + (h.payoutOverdue || 0);
                    const pb = h.payoutBankDetails || {};
                    return (
                      <tr key={h.hotelId} className="border-b last:border-0">
                        <td className="p-2.5">
                          <div className="font-bold">{h.hotelName}</div>
                          <div className="text-muted-foreground">{h.location}</div>
                          {pb.accountNumber ? (
                            <div className="text-[11px] font-mono text-neutral-700 mt-0.5">
                              {pb.bankName} • {pb.accountName} • {pb.accountNumber}
                            </div>
                          ) : (
                            <div className="text-[11px] text-amber-700 mt-0.5">
                              No payout bank saved yet
                            </div>
                          )}
                        </td>
                        <td className="p-2.5">
                          <Badge variant="outline">
                            {h.effectiveCommissionRate}%
                          </Badge>
                        </td>
                        <td className="p-2.5 text-blue-700 font-semibold">
                          {formatPrice(h.payoutEscrowHeld || 0)}
                        </td>
                        <td className="p-2.5 text-amber-700 font-semibold">
                          {formatPrice(h.payoutPayable || 0)}
                        </td>
                        <td className="p-2.5 text-red-700 font-bold">
                          {formatPrice(h.payoutOverdue || 0)}
                        </td>
                        <td className="p-2.5 text-emerald-700 font-semibold">
                          {formatPrice(h.payoutPaid || 0)}
                        </td>
                        <td className="p-2.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditHotelRate(h)}
                              className="h-7 text-xs"
                            >
                              Set Cut %
                            </Button>
                            {totalOwedNow > 0 && (
                              <Button
                                size="sm"
                                onClick={() => handleSettleHotelPayouts(h)}
                                className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                              >
                                <CheckCircle2 className="h-3 w-3" /> Send Payout
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Per-Booking Payout Ledger */}
      <Card className="rounded-2xl overflow-hidden">
        <CardContent className="p-5 space-y-3">
          <h3 className="font-bold text-base">
            Itemized Hotel Payout Ledger ({ledger.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-neutral-50 text-left">
                  <th className="p-2.5">Ref / Hotel</th>
                  <th className="p-2.5">Collected</th>
                  <th className="p-2.5">Cut (%)</th>
                  <th className="p-2.5">Hotel Net</th>
                  <th className="p-2.5">Payout Status &amp; Due Date</th>
                  <th className="p-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {ledger.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="p-6 text-center text-muted-foreground"
                    >
                      No payout ledger entries yet. Verified bookings will appear
                      here automatically.
                    </td>
                  </tr>
                ) : (
                  ledger.map((row) => (
                  <tr key={row._id} className="border-b last:border-0">
                    <td className="p-2.5">
                      <div className="font-mono font-semibold">
                        {row.bookingRef}
                      </div>
                      <div className="font-medium">{row.hotelName}</div>
                      <div className="text-muted-foreground">
                        {row.guestName} • {String(row.status || "").replace(/_/g, " ")}
                      </div>
                    </td>
                    <td className="p-2.5 font-semibold">
                      {formatPrice(row.finalAmount)}
                    </td>
                    <td className="p-2.5 text-purple-700 font-semibold">
                      {formatPrice(row.commissionAmount)} ({row.commissionRate}%)
                    </td>
                    <td className="p-2.5 text-emerald-700 font-bold">
                      {formatPrice(row.hotelNetAmount)}
                    </td>
                    <td className="p-2.5 space-y-1">
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${
                          PAYOUT_BADGE[row.payoutStatus] || ""
                        }`}
                      >
                        {(row.payoutStatus || "Pending_Payment").replace(
                          /_/g,
                          " "
                        )}
                      </Badge>
                      {row.payoutDueDate &&
                        ["Escrow_Held", "Payable", "Overdue"].includes(
                          row.payoutStatus
                        ) && (
                          <div className="text-[10px] text-muted-foreground">
                            Due:{" "}
                            {new Date(row.payoutDueDate).toLocaleDateString()}
                          </div>
                        )}
                      {row.payoutReminderCount > 0 && (
                        <div className="text-[10px] text-red-700 font-semibold">
                          Partner Escalated ({row.payoutReminderCount}×)
                          {row.payoutDisputeNote
                            ? `: ${row.payoutDisputeNote}`
                            : ""}
                        </div>
                      )}
                      {row.payoutReference && (
                        <div className="text-[10px] text-muted-foreground">
                          Ref: {row.payoutReference}
                        </div>
                      )}
                    </td>
                    <td className="p-2.5 text-right">
                      {["Escrow_Held", "Payable", "Overdue"].includes(
                        row.payoutStatus
                      ) && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSettleSingleBooking(row)}
                          className="h-7 text-xs"
                        >
                          Mark Sent
                        </Button>
                      )}
                    </td>
                  </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
