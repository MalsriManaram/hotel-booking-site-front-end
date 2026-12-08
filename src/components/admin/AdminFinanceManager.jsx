import { useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Landmark,
  MessageSquare,
  Trash2,
} from "lucide-react";
import {
  useGetAdminFinanceSummaryQuery,
  useUpdateHotelCommissionRateMutation,
  useSettleSingleBookingCommissionMutation,
  useSettleHotelDueCommissionsMutation,
  useReplyPartnerPayoutMessageAdminMutation,
  useDeleteBookingAdminMutation,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { KpiRowSkeleton, TableSkeleton } from "@/components/common/skeletons";
import {
  FilamentBadge,
  FilamentTable,
} from "@/components/portal/FilamentTable";
import ActionPromptDialog from "@/components/portal/ActionPromptDialog";
import PartnerPayoutProofDialog from "@/components/admin/PartnerPayoutProofDialog";
import PayoutCommunicationDialog from "@/components/portal/PayoutCommunicationDialog";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const PAYOUT_TONE = {
  Pending_Payment: "neutral",
  Escrow_Held: "info",
  Payable: "warning",
  Overdue: "danger",
  Paid_To_Hotel: "success",
  Voided: "neutral",
};

export default function AdminFinanceManager({ onOpenBankSettings }) {
  const { formatPrice } = useCurrency();
  const { data, isLoading, isError, refetch } = useGetAdminFinanceSummaryQuery();

  const [hotelSearch, setHotelSearch] = useState("");
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [ledgerFilter, setLedgerFilter] = useState("ALL");
  const [promptConfig, setPromptConfig] = useState(null);
  const [isPromptSubmitting, setIsPromptSubmitting] = useState(false);
  const [payoutModalState, setPayoutModalState] = useState(null);
  const [proofPreviewRow, setProofPreviewRow] = useState(null);
  const [chatRowId, setChatRowId] = useState(null);

  const [updateHotelRate] = useUpdateHotelCommissionRateMutation();
  const [settleSingle, { isLoading: isSettlingSingle }] =
    useSettleSingleBookingCommissionMutation();
  const [settleHotelDue, { isLoading: isSettlingBatch }] =
    useSettleHotelDueCommissionsMutation();
  const [replyPartnerMsg, { isLoading: isReplyingMsg }] =
    useReplyPartnerPayoutMessageAdminMutation();
  const [deleteBookingAdmin, { isLoading: isDeletingRow }] =
    useDeleteBookingAdminMutation();

  const handleDeleteLedgerRow = async (row) => {
    try {
      const res = await deleteBookingAdmin(row._id).unwrap();
      toast.success(
        res?.message || `Deleted payout record ${row.bookingRef}`
      );
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete payout record");
    }
  };

  const handleEditHotelRate = (hotel) => {
    setPromptConfig({
      title: `Custom Website Commission — ${hotel.hotelName}`,
      description: `Set a custom StayLux platform commission percentage for this property, or leave blank to use the platform default (${data?.defaultCommissionRate ?? 10}%).`,
      tone: "default",
      inputType: "number",
      inputLabel: "Commission Percentage (%)",
      inputPlaceholder: `Default ${data?.defaultCommissionRate ?? 10}%`,
      inputHelper: "Enter a value between 0 and 50 (e.g. 12.5), or leave blank for default.",
      initialValue:
        hotel.customCommissionRate != null ? String(hotel.customCommissionRate) : "",
      min: 0,
      max: 50,
      step: "0.5",
      required: false,
      confirmLabel: "Save Commission %",
      onConfirm: async (val) => {
        setIsPromptSubmitting(true);
        try {
          const res = await updateHotelRate({
            hotelId: hotel.hotelId,
            commissionRate: val.trim() === "" ? null : Number(val),
          }).unwrap();
          toast.success(res.message || "Hotel commission rate updated");
          setPromptConfig(null);
        } catch (err) {
          toast.error(err?.data?.message || "Failed to update hotel rate");
        } finally {
          setIsPromptSubmitting(false);
        }
      },
    });
  };

  const handleSettleHotelPayouts = (hotel) => {
    const owed = (hotel.payoutPayable || 0) + (hotel.payoutOverdue || 0);
    setPayoutModalState({
      mode: "hotel",
      hotel,
      title: `Send Hotel Payout & Proof — ${hotel.hotelName}`,
      description: `Upload your bank transfer proof for ${formatPrice(
        owed
      )} net payout to ${hotel.hotelName}. All payable/overdue bookings for this property will be marked Paid to Hotel and the partner will be notified by email.`,
      hotelName: hotel.hotelName,
      netAmountFormatted: formatPrice(owed),
      bankDetails: hotel.payoutBankDetails,
      defaultReference: `PAYOUT-${new Date().toISOString().slice(0, 10)}`,
      existingProofImage: "",
      existingNote: "",
    });
  };

  const handleSettleSingleBooking = (row) => {
    setPayoutModalState({
      mode: "single",
      row,
      title:
        row.payoutStatus === "Paid_To_Hotel"
          ? `Update Payout Proof — ${row.bookingRef}`
          : `Confirm Partner Payout & Proof — ${row.bookingRef}`,
      description: `Upload your bank transfer proof slip for ${formatPrice(
        row.hotelNetAmount
      )} net payout to ${row.hotelName}. The partner will receive an automated email and can inspect this slip in their dashboard.`,
      hotelName: row.hotelName,
      netAmountFormatted: formatPrice(row.hotelNetAmount),
      bankDetails: row.partnerPayoutBankDetails,
      defaultReference: row.payoutReference || `PAYOUT-${row.bookingRef}`,
      existingProofImage: row.payoutProofImage || "",
      existingNote: row.payoutProofNote || "",
    });
  };

  const handleSubmitPayoutProof = async ({
    payoutReference,
    payoutProofImage,
    payoutProofNote,
  }) => {
    if (!payoutModalState) return;
    try {
      if (payoutModalState.mode === "hotel") {
        const res = await settleHotelDue({
          hotelId: payoutModalState.hotel.hotelId,
          payoutReference,
          payoutProofImage,
          payoutProofNote,
        }).unwrap();
        toast.success(
          res.message || "Hotel payouts confirmed with proof and partner emailed!"
        );
      } else {
        const res = await settleSingle({
          id: payoutModalState.row._id,
          payoutStatus: "Paid_To_Hotel",
          payoutReference,
          payoutProofImage,
          payoutProofNote,
        }).unwrap();
        toast.success(
          res.message ||
            `Confirmed ${payoutModalState.row.bookingRef} payout with proof!`
        );
      }
      setPayoutModalState(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to confirm hotel payout");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <KpiRowSkeleton count={4} />
        <TableSkeleton rows={5} columns={6} />
      </div>
    );
  }

  const totals = data?.totals || {};
  const hotels = data?.hotels || [];
  const ledger = data?.ledger || [];
  const chatRow = chatRowId
    ? ledger.find((r) => r._id === chatRowId) || null
    : null;

  const handleAdminReplyPartner = async (message) => {
    if (!chatRow) return false;
    try {
      const res = await replyPartnerMsg({
        id: chatRow._id,
        message,
      }).unwrap();
      toast.success(res?.message || "Reply sent to hotel partner");
      return true;
    } catch (err) {
      toast.error(err?.data?.message || "Failed to send reply");
      return false;
    }
  };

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
    if (ledgerFilter !== "ALL" && row.payoutStatus !== ledgerFilter) {
      return false;
    }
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
    {
      id: "Voided",
      label: "Voided",
      count: ledger.filter((r) => r.payoutStatus === "Voided").length,
    },
  ];

  const due24hHotels = hotels.filter(
    (h) => (h.payoutPayable || 0) + (h.payoutOverdue || 0) > 0
  );
  const totalDue24h =
    (totals.payoutPayable || 0) + (totals.payoutOverdue || 0);

  return (
    <div className="space-y-4">
      {isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-red-900">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            Could not load hotel payout data from the server.
          </span>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      {/* 24-Hour Hotel Partner Payout Dispatch Banner */}
      <div
        className={`rounded-xl border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          totalDue24h > 0
            ? "border-amber-300 bg-amber-50/70 text-amber-950"
            : "border-emerald-200 bg-emerald-50/50 text-emerald-950"
        }`}
      >
        <div className="space-y-0.5 text-xs">
          <p className="font-bold">
            Every {data?.payoutCycleHours ?? 24}h Partner Payout Dispatch Cycle
          </p>
          <p className="opacity-90">
            {totalDue24h > 0
              ? `${due24hHotels.length} hotel partner(s) have ${formatPrice(
                  totalDue24h
                )} in verified net payouts ready to send within the ${
                  data?.payoutCycleHours ?? 24
                }-hour SLA.`
              : "All verified non-zero hotel partner payouts are settled for this 24-hour cycle."}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {totalDue24h > 0 && (
            <FilamentBadge tone={totals.payoutOverdue > 0 ? "danger" : "warning"}>
              {formatPrice(totalDue24h)} Due Now
            </FilamentBadge>
          )}
          {onOpenBankSettings && (
            <Button
              size="sm"
              variant="outline"
              onClick={onOpenBankSettings}
              className="h-8 text-xs bg-white rounded-lg gap-1.5"
            >
              <Landmark className="h-3.5 w-3.5" />
              Bank Details
            </Button>
          )}
        </div>
      </div>

      {/* Compact KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="rounded-xl border-neutral-200/90 shadow-xs">
          <CardContent className="p-4">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
              Bank Transfers Collected
            </p>
            <p className="text-2xl font-bold mt-1 tabular-nums">
              {formatPrice(totals.grossCollected || 0)}
            </p>
            <p className="text-[11px] text-emerald-700 font-semibold mt-0.5 tabular-nums">
              Website Cut Retained:{" "}
              {formatPrice(totals.platformCommissionRetained || 0)}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-neutral-200/90 shadow-xs">
          <CardContent className="p-4">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
              Hotel Payouts Due ({data?.payoutCycleHours ?? 24}h)
            </p>
            <p className="text-2xl font-bold mt-1 text-amber-700 tabular-nums">
              {formatPrice(totalDue24h)}
            </p>
            <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
              In Escrow: {formatPrice(totals.payoutEscrowHeld || 0)}
            </p>
          </CardContent>
        </Card>

        <Card
          className={`rounded-xl shadow-xs ${
            (totals.payoutOverdue || 0) > 0
              ? "border-red-300 bg-red-50/40"
              : "border-neutral-200/90"
          }`}
        >
          <CardContent className="p-4">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500 flex items-center gap-1">
              {(totals.payoutOverdue || 0) > 0 && (
                <AlertTriangle className="h-3.5 w-3.5 text-red-600" />
              )}
              Overdue Hotel Payouts
            </p>
            <p
              className={`text-2xl font-bold mt-1 tabular-nums ${
                (totals.payoutOverdue || 0) > 0
                  ? "text-red-700"
                  : "text-neutral-900"
              }`}
            >
              {formatPrice(totals.payoutOverdue || 0)}
            </p>
            <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
              Transferred to Hotels:{" "}
              {formatPrice(totals.payoutPaidToHotels || 0)}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-neutral-200/90 shadow-xs">
          <CardContent className="p-4">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
              Pending Guest Refunds
            </p>
            <p className="text-2xl font-bold mt-1 text-sky-700 tabular-nums">
              {formatPrice(totals.pendingRefundsTotal || 0)}
            </p>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              Default Cut: <strong>{data?.defaultCommissionRate ?? 10}%</strong>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Per-Hotel Net Payouts Filament Table */}
      <FilamentTable
        title={`Hotel Partner Net Payout Balances (${hotels.length})`}
        description="Review per-property commission rates, partner receiving bank accounts, and settle due net balances."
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
        description="Per-booking commission breakdown, 24h settlement schedule, and partner transfer references."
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
              <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                {row.payoutProofImage && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setProofPreviewRow(row)}
                    className="h-7 px-2 text-[11px] rounded-md border-emerald-200 text-emerald-800 hover:bg-emerald-50 gap-1"
                  >
                    <Eye className="h-3 w-3" />
                    Proof
                  </Button>
                )}
                {(row.payoutMessages?.length > 0 ||
                  row.payoutReminderCount > 0) && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setChatRowId(row._id)}
                    className="h-7 px-2 text-[11px] rounded-md border-red-300 bg-red-50 text-red-800 hover:bg-red-100 gap-1"
                  >
                    <MessageSquare className="h-3 w-3" />
                    Reply ({row.payoutMessages?.length || row.payoutReminderCount})
                  </Button>
                )}
                {["Escrow_Held", "Payable", "Overdue"].includes(
                  row.payoutStatus
                ) &&
                  Number(row.hotelNetAmount) > 0 &&
                  Number(row.finalAmount) > 0 && (
                    <Button
                      size="sm"
                      onClick={() => handleSettleSingleBooking(row)}
                      className="h-7 px-2.5 text-[11px] rounded-md bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      Send Proof
                    </Button>
                  )}
                {row.payoutStatus === "Paid_To_Hotel" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleSettleSingleBooking(row)}
                    className="h-7 px-2 text-[11px] rounded-md"
                  >
                    Update
                  </Button>
                )}
                {(row.payoutStatus === "Voided" ||
                  ["Canceled", "Expired", "No_Show"].includes(row.status) ||
                  Number(row.finalAmount) <= 0) && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isDeletingRow}
                        className="h-7 w-7 p-0 rounded-md text-red-600 hover:bg-red-50 hover:text-red-700"
                        title="Delete unnecessary voided/canceled record"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Delete Payout Record {row.bookingRef}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          Permanently remove this{" "}
                          <strong>
                            {(row.payoutStatus || "Voided").replace(/_/g, " ")}
                          </strong>{" "}
                          record for <strong>{row.hotelName}</strong>? This
                          deletes the underlying canceled/voided reservation and
                          cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDeleteLedgerRow(row)}
                          className="bg-red-600 hover:bg-red-700 text-white"
                        >
                          Delete Record
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            </td>
          </>
        )}
      />

      <ActionPromptDialog
        open={Boolean(promptConfig)}
        onOpenChange={(open) => !open && setPromptConfig(null)}
        isSubmitting={isPromptSubmitting}
        {...(promptConfig || {})}
      />

      <PartnerPayoutProofDialog
        open={Boolean(payoutModalState)}
        onOpenChange={(open) => !open && setPayoutModalState(null)}
        title={payoutModalState?.title}
        description={payoutModalState?.description}
        hotelName={payoutModalState?.hotelName}
        netAmountFormatted={payoutModalState?.netAmountFormatted}
        bankDetails={payoutModalState?.bankDetails}
        defaultReference={payoutModalState?.defaultReference}
        existingProofImage={payoutModalState?.existingProofImage}
        existingNote={payoutModalState?.existingNote}
        isSubmitting={isSettlingSingle || isSettlingBatch}
        onSubmit={handleSubmitPayoutProof}
      />

      <Dialog
        open={Boolean(proofPreviewRow)}
        onOpenChange={(v) => !v && setProofPreviewRow(null)}
      >
        <DialogContent className="max-w-2xl rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              Partner Payout Proof — {proofPreviewRow?.bookingRef}
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="bg-emerald-50 text-emerald-900 border border-emerald-200 px-2.5 py-1 rounded-md font-semibold">
              Paid to {proofPreviewRow?.hotelName}:{" "}
              {formatPrice(Number(proofPreviewRow?.hotelNetAmount) || 0)}
            </span>
            {proofPreviewRow?.payoutReference && (
              <span className="font-mono bg-neutral-100 px-2.5 py-1 rounded-md">
                Ref: {proofPreviewRow.payoutReference}
              </span>
            )}
          </div>
          {proofPreviewRow?.payoutProofNote && (
            <p className="text-xs bg-neutral-50 border rounded-lg px-3 py-2 text-neutral-700">
              <strong>Note:</strong> {proofPreviewRow.payoutProofNote}
            </p>
          )}
          {proofPreviewRow?.payoutProofImage && (
            <img
              src={proofPreviewRow.payoutProofImage}
              alt="Partner payout transfer proof"
              className="w-full max-h-[60vh] object-contain rounded-xl border"
            />
          )}
        </DialogContent>
      </Dialog>

      <PayoutCommunicationDialog
        open={Boolean(chatRow)}
        onOpenChange={(open) => !open && setChatRowId(null)}
        role="admin"
        booking={chatRow}
        netAmountFormatted={
          chatRow ? formatPrice(Number(chatRow.hotelNetAmount) || 0) : ""
        }
        isSending={isReplyingMsg}
        onSendMessage={handleAdminReplyPartner}
      />
    </div>
  );
}
