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
import {
  FilamentBadge,
  FilamentTable,
} from "@/components/portal/FilamentTable";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const PAYOUT_TONE = {
  Pending_Payment: "neutral",
  Escrow_Held: "info",
  Payable: "warning",
  Overdue: "danger",
  Paid_To_Hotel: "success",
  Voided: "neutral",
};

export default function AdminFinanceManager() {
  const { formatPrice } = useCurrency();
  const { data, isLoading, isError, refetch } = useGetAdminFinanceSummaryQuery();

  const [hotelSearch, setHotelSearch] = useState("");
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [ledgerFilter, setLedgerFilter] = useState("ALL");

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

  const filteredHotels = hotels.filter((h) => {
    const q = hotelSearch.trim().toLowerCase();
    if (!q) return true;
    return [h.hotelName, h.location, h.payoutBankDetails?.bankName]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  const filteredLedger = ledger.filter((row) => {
    if (ledgerFilter !== "ALL" && row.payoutStatus !== ledgerFilter) return false;
    const q = ledgerSearch.trim().toLowerCase();
    if (!q) return true;
    return [row.bookingRef, row.hotelName, row.guestName, row.payoutReference]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  const ledgerTabs = [
    { id: "ALL", label: "All", count: ledger.length },
    {
      id: "Overdue",
      label: "Overdue",
      count: ledger.filter((r) => r.payoutStatus === "Overdue").length,
      tone: "danger",
    },
    {
      id: "Payable",
      label: "Payable",
      count: ledger.filter((r) => r.payoutStatus === "Payable").length,
      tone: "warning",
    },
    {
      id: "Escrow_Held",
      label: "In Escrow",
      count: ledger.filter((r) => r.payoutStatus === "Escrow_Held").length,
      tone: "info",
    },
    {
      id: "Paid_To_Hotel",
      label: "Paid",
      count: ledger.filter((r) => r.payoutStatus === "Paid_To_Hotel").length,
      tone: "success",
    },
  ];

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

      {/* Per-Hotel Net Payouts Filament Table */}
      <FilamentTable
        title={`Hotel Partner Net Payout Balances (${hotels.length})`}
        description="Review per-property commission rates, saved payout bank accounts, and settle due net balances."
        searchValue={hotelSearch}
        onSearchChange={setHotelSearch}
        searchPlaceholder="Search property, city, or bank..."
        columns={[
          { key: "hotel", label: "Hotel & Payout Bank" },
          { key: "cut", label: "Cut %" },
          { key: "escrow", label: "Escrow" },
          { key: "payable", label: "Payable Now" },
          { key: "overdue", label: "Overdue" },
          { key: "paid", label: "Paid to Hotel" },
          { key: "actions", label: "Actions", align: "right" },
        ]}
        rows={filteredHotels}
        rowKey={(h) => h.hotelId}
        emptyTitle="No hotel balances found"
        emptyDescription="Properties and their net payout balances will appear here."
        renderRow={(h) => {
          const totalOwedNow = (h.payoutPayable || 0) + (h.payoutOverdue || 0);
          const pb = h.payoutBankDetails || {};
          return (
            <>
              <td className="px-4 py-3.5 min-w-[230px]">
                <p className="font-semibold text-neutral-950">{h.hotelName}</p>
                <p className="text-[11px] text-neutral-500">{h.location}</p>
                {pb.accountNumber ? (
                  <p className="text-[11px] font-mono text-neutral-700 mt-0.5">
                    {pb.bankName} · {pb.accountName} · {pb.accountNumber}
                  </p>
                ) : (
                  <p className="text-[11px] text-amber-700 mt-0.5">
                    No payout bank saved yet
                  </p>
                )}
              </td>
              <td className="px-4 py-3.5 whitespace-nowrap">
                <FilamentBadge tone="purple">
                  {h.effectiveCommissionRate}%
                </FilamentBadge>
              </td>
              <td className="px-4 py-3.5 text-sky-700 font-semibold tabular-nums whitespace-nowrap">
                {formatPrice(h.payoutEscrowHeld || 0)}
              </td>
              <td className="px-4 py-3.5 text-amber-700 font-semibold tabular-nums whitespace-nowrap">
                {formatPrice(h.payoutPayable || 0)}
              </td>
              <td className="px-4 py-3.5 text-red-700 font-bold tabular-nums whitespace-nowrap">
                {formatPrice(h.payoutOverdue || 0)}
              </td>
              <td className="px-4 py-3.5 text-emerald-700 font-semibold tabular-nums whitespace-nowrap">
                {formatPrice(h.payoutPaid || 0)}
              </td>
              <td className="px-4 py-3.5 text-right whitespace-nowrap">
                <div className="inline-flex items-center justify-end gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEditHotelRate(h)}
                    className="h-7 px-2.5 text-[11px] rounded-md"
                  >
                    Set Cut %
                  </Button>
                  {totalOwedNow > 0 && (
                    <Button
                      size="sm"
                      onClick={() => handleSettleHotelPayouts(h)}
                      className="h-7 px-2.5 text-[11px] rounded-md bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Send Payout
                    </Button>
                  )}
                </div>
              </td>
            </>
          );
        }}
      />

      {/* Per-Booking Payout Ledger Filament Table */}
      <FilamentTable
        title={`Itemized Hotel Payout Ledger (${ledger.length})`}
        description="Per-booking commission breakdown, escrow release schedule, and partner transfer references."
        tabs={ledgerTabs}
        activeTab={ledgerFilter}
        onTabChange={setLedgerFilter}
        searchValue={ledgerSearch}
        onSearchChange={setLedgerSearch}
        searchPlaceholder="Search booking ref, hotel, or guest..."
        columns={[
          { key: "ref", label: "Ref & Property" },
          { key: "collected", label: "Collected" },
          { key: "cut", label: "Website Cut" },
          { key: "net", label: "Hotel Net" },
          { key: "status", label: "Payout Status & Due" },
          { key: "action", label: "Action", align: "right" },
        ]}
        rows={filteredLedger}
        emptyTitle="No payout ledger entries"
        emptyDescription="Verified bookings will appear here automatically."
        renderRow={(row) => (
          <>
            <td className="px-4 py-3.5 min-w-[210px]">
              <p className="font-mono text-[11px] font-bold text-neutral-900">
                {row.bookingRef}
              </p>
              <p className="font-medium text-neutral-900">{row.hotelName}</p>
              <p className="text-[11px] text-neutral-500">
                {row.guestName} · {String(row.status || "").replace(/_/g, " ")}
              </p>
            </td>
            <td className="px-4 py-3.5 font-semibold text-neutral-900 tabular-nums whitespace-nowrap">
              {formatPrice(row.finalAmount)}
            </td>
            <td className="px-4 py-3.5 text-violet-700 font-semibold tabular-nums whitespace-nowrap">
              {formatPrice(row.commissionAmount)} ({row.commissionRate}%)
            </td>
            <td className="px-4 py-3.5 text-emerald-700 font-bold tabular-nums whitespace-nowrap">
              {formatPrice(row.hotelNetAmount)}
            </td>
            <td className="px-4 py-3.5 space-y-1 whitespace-nowrap">
              <FilamentBadge tone={PAYOUT_TONE[row.payoutStatus] || "neutral"}>
                {(row.payoutStatus || "Pending_Payment").replace(/_/g, " ")}
              </FilamentBadge>
              {row.payoutDueDate &&
                ["Escrow_Held", "Payable", "Overdue"].includes(
                  row.payoutStatus
                ) && (
                  <p className="text-[10px] text-neutral-500 tabular-nums">
                    Due: {new Date(row.payoutDueDate).toLocaleDateString()}
                  </p>
                )}
              {row.payoutReminderCount > 0 && (
                <p className="text-[10px] text-red-700 font-semibold whitespace-normal max-w-[200px]">
                  Partner Escalated ({row.payoutReminderCount}×)
                  {row.payoutDisputeNote ? `: ${row.payoutDisputeNote}` : ""}
                </p>
              )}
              {row.payoutReference && (
                <p className="text-[10px] font-mono text-neutral-500">
                  Ref: {row.payoutReference}
                </p>
              )}
            </td>
            <td className="px-4 py-3.5 text-right whitespace-nowrap">
              {["Escrow_Held", "Payable", "Overdue"].includes(
                row.payoutStatus
              ) && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleSettleSingleBooking(row)}
                  className="h-7 px-2.5 text-[11px] rounded-md"
                >
                  Mark Sent
                </Button>
              )}
            </td>
          </>
        )}
      />
    </div>
  );
}
