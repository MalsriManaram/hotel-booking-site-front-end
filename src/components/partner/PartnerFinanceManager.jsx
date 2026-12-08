import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Bell, Printer } from "lucide-react";
import {
  useGetPartnerFinanceSummaryQuery,
  useSendPartnerPayoutReminderMutation,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { KpiRowSkeleton, TableSkeleton } from "@/components/common/skeletons";
import {
  FilamentBadge,
  FilamentTable,
} from "@/components/portal/FilamentTable";
import ActionPromptDialog from "@/components/portal/ActionPromptDialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const PAYOUT_TONE = {
  Pending_Payment: "neutral",
  Escrow_Held: "info",
  Payable: "warning",
  Overdue: "danger",
  Paid_To_Hotel: "success",
  Voided: "neutral",
};

const escapeHtml = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export default function PartnerFinanceManager() {
  const { formatPrice } = useCurrency();
  const { data, isLoading, isError, refetch } =
    useGetPartnerFinanceSummaryQuery();
  const [sendReminder, { isLoading: isSendingReminder }] =
    useSendPartnerPayoutReminderMutation();
  const [ledgerFilter, setLedgerFilter] = useState("ALL");
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [reminderRow, setReminderRow] = useState(null);

  const handleSendReminder = (row) => {
    setReminderRow(row);
  };

  const handleConfirmReminder = async (note) => {
    if (!reminderRow) return;
    try {
      const res = await sendReminder({
        id: reminderRow._id,
        note: note.trim(),
      }).unwrap();
      toast.success(res.message || "Payout reminder sent to StayLux Admin");
      setReminderRow(null);
    } catch (err) {
      toast.error(err?.data?.message || "Could not send reminder");
    }
  };

  const handlePrintStatement = (ledger, totals) => {
    const win = window.open("", "_blank", "noopener,noreferrer,width=840,height=720");
    if (!win) return;
    const rowsHtml = ledger
      .map(
        (r) => `
      <tr>
        <td>${escapeHtml(r.bookingRef)}</td>
        <td>${escapeHtml(r.hotelName)}</td>
        <td>${escapeHtml(new Date(r.arrivalDate).toLocaleDateString())}</td>
        <td>$${escapeHtml(r.finalAmount)}</td>
        <td>$${escapeHtml(r.commissionAmount)} (${escapeHtml(r.commissionRate)}%)</td>
        <td><strong>$${escapeHtml(r.hotelNetAmount)}</strong></td>
        <td>${escapeHtml((r.payoutStatus || "").replace(/_/g, " "))}</td>
        <td>${escapeHtml(
          r.payoutDueDate ? new Date(r.payoutDueDate).toLocaleDateString() : "—"
        )}</td>
      </tr>`
      )
      .join("");

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>StayLux Hotel Partner Settlement Statement</title>
          <style>
            body { font-family: system-ui, sans-serif; padding: 28px; color: #111827; }
            h1 { margin: 0 0 4px; }
            table { width: 100%; border-collapse: collapse; margin-top: 18px; font-size: 12px; }
            th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; }
            th { background: #f3f4f6; }
          </style>
        </head>
        <body>
          <h1>StayLux Partner Net Payout Statement</h1>
          <p>Generated: ${escapeHtml(new Date().toLocaleString())}</p>
          <p>
            <strong>Total Net Earnings:</strong> $${escapeHtml(totals.netHotelEarnings || 0)} USD |
            <strong>Payable:</strong> $${escapeHtml(totals.payoutPayable || 0)} USD |
            <strong>Overdue:</strong> $${escapeHtml(totals.payoutOverdue || 0)} USD |
            <strong>Paid:</strong> $${escapeHtml(totals.payoutPaidToHotel || 0)} USD
          </p>
          <table>
            <thead>
              <tr>
                <th>Ref</th><th>Property</th><th>Arrival</th><th>Gross</th><th>Commission</th><th>Net Payout</th><th>Status</th><th>Due Date</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <script>window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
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
  const policy = data?.payoutPolicy || {};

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
      label: "Escrow",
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
      {(totals.payoutOverdue || 0) > 0 && (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-950 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">
              You have {formatPrice(totals.payoutOverdue)} in overdue net
              payouts from StayLux.
            </p>
            <p className="text-xs">
              Click <strong>Send Reminder</strong> on any overdue booking below
              to log an official escalation to StayLux Admin, export your
              settlement statement, or pause new listings in <em>My Properties</em>{" "}
              until settled.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="rounded-xl border-neutral-200/90 shadow-xs">
          <CardContent className="p-4">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
              Your Net Hotel Earnings
            </p>
            <p className="text-2xl font-bold mt-1 text-emerald-700 tabular-nums">
              {formatPrice(totals.netHotelEarnings || 0)}
            </p>
            <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
              Gross: {formatPrice(totals.grossRevenue || 0)} · Cut:{" "}
              {formatPrice(totals.totalCommissionDeducted || 0)}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-neutral-200/90 shadow-xs">
          <CardContent className="p-4">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
              Held in Escrow
            </p>
            <p className="text-2xl font-bold mt-1 text-sky-700 tabular-nums">
              {formatPrice(totals.payoutEscrowHeld || 0)}
            </p>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              {policy.payoutReleaseRule === "within_24h"
                ? "Releases immediately after verification"
                : `Releases after ${policy.freeCancellationDays ?? 7}-day cutoff`}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-neutral-200/90 shadow-xs">
          <CardContent className="p-4">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
              Payable &amp; Overdue Now
            </p>
            <p className="text-2xl font-bold mt-1 text-amber-700 tabular-nums">
              {formatPrice(
                (totals.payoutPayable || 0) + (totals.payoutOverdue || 0)
              )}
            </p>
            <p className="text-[11px] text-red-700 font-semibold mt-0.5 tabular-nums">
              Overdue: {formatPrice(totals.payoutOverdue || 0)}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-neutral-200/90 shadow-xs">
          <CardContent className="p-4">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
              Transferred to Your Bank
            </p>
            <p className="text-2xl font-bold mt-1 tabular-nums">
              {formatPrice(totals.payoutPaidToHotel || 0)}
            </p>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              Admin SLA: every {policy.payoutCycleHours ?? 24} hours
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Per-Property Summary */}
      {hotels.length > 0 && (
        <Card className="rounded-2xl">
          <CardContent className="p-5 space-y-3">
            <h3 className="font-bold text-base">
              Commission &amp; Payout Bank by Property
            </h3>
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
                    Net Earnings:{" "}
                    <strong className="text-emerald-700">
                      {formatPrice(h.netEarnings)}
                    </strong>{" "}
                    • Payable:{" "}
                    <strong className="text-amber-700">
                      {formatPrice((h.payoutPayable || 0) + (h.payoutOverdue || 0))}
                    </strong>
                  </p>
                  {h.payoutBankDetails?.accountNumber ? (
                    <p className="text-[11px] font-mono text-neutral-600">
                      Bank: {h.payoutBankDetails.bankName} •{" "}
                      {h.payoutBankDetails.accountNumber}
                    </p>
                  ) : (
                    <p className="text-[11px] text-amber-700">
                      Add your payout bank account in Payout Bank Details.
                    </p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Itemized Net Payout Statement Filament Table */}
      <FilamentTable
        title={`Itemized Net Payout Statement (${ledger.length})`}
        description="Complete booking-by-booking settlement ledger after StayLux platform commission."
        tabs={ledgerTabs}
        activeTab={ledgerFilter}
        onTabChange={setLedgerFilter}
        searchValue={ledgerSearch}
        onSearchChange={setLedgerSearch}
        searchPlaceholder="Search booking ref, property, or transfer ref..."
        isError={isError}
        errorMessage="Could not load partner finance ledger."
        onRetry={refetch}
        headerActions={
          ledger.length > 0 ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handlePrintStatement(ledger, totals)}
              className="h-9 rounded-lg gap-1.5 text-xs font-semibold"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Statement
            </Button>
          ) : null
        }
        columns={[
          { key: "ref", label: "Ref & Property" },
          { key: "stay", label: "Guest & Stay" },
          { key: "gross", label: "Gross" },
          { key: "cut", label: "Website Cut" },
          { key: "net", label: "Your Net" },
          { key: "status", label: "Payout Status & Due" },
          { key: "action", label: "Action", align: "right" },
        ]}
        rows={filteredLedger}
        emptyTitle="No payout statements found"
        emptyDescription="Confirmed bookings and net payouts will appear here automatically."
        renderRow={(row) => (
          <>
            <td className="px-4 py-3.5 min-w-[190px]">
              <p className="font-mono text-[11px] font-bold text-neutral-900">
                {row.bookingRef}
              </p>
              <p className="text-neutral-600 truncate max-w-[200px]">
                {row.hotelName}
              </p>
            </td>
            <td className="px-4 py-3.5 min-w-[180px]">
              <p className="font-medium text-neutral-900">{row.guestName}</p>
              <p className="text-[11px] text-neutral-500 tabular-nums">
                {row.roomsCount} × {row.roomName} (
                {new Date(row.arrivalDate).toLocaleDateString()})
              </p>
            </td>
            <td className="px-4 py-3.5 font-semibold text-neutral-900 tabular-nums whitespace-nowrap">
              {formatPrice(row.finalAmount)}
            </td>
            <td className="px-4 py-3.5 text-violet-700 font-semibold tabular-nums whitespace-nowrap">
              −{formatPrice(row.commissionAmount)} ({row.commissionRate}%)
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
              {row.payoutReference && (
                <p className="text-[10px] text-emerald-700 font-mono">
                  Ref: {row.payoutReference}
                </p>
              )}
            </td>
            <td className="px-4 py-3.5 text-right whitespace-nowrap">
              {["Payable", "Overdue"].includes(row.payoutStatus) &&
                Number(row.hotelNetAmount) > 0 &&
                Number(row.finalAmount) > 0 && (
                  <Button
                    size="sm"
                    variant={
                      row.payoutStatus === "Overdue" ? "destructive" : "outline"
                    }
                    disabled={isSendingReminder}
                    onClick={() => handleSendReminder(row)}
                    className="h-7 px-2.5 text-[11px] rounded-md gap-1"
                  >
                    <Bell className="h-3 w-3" />
                    Send Reminder
                  </Button>
                )}
            </td>
          </>
        )}
      />

      <ActionPromptDialog
        open={Boolean(reminderRow)}
        onOpenChange={(open) => !open && setReminderRow(null)}
        title={`Send Payout Reminder — ${reminderRow?.bookingRef || ""}`}
        description={
          reminderRow
            ? `Log an official payout reminder to StayLux Admin regarding your ${reminderRow.payoutStatus
                ?.toLowerCase()
                .replace(/_/g, " ")} net payout of ${formatPrice(
                reminderRow.hotelNetAmount || 0
              )}.`
            : ""
        }
        tone={reminderRow?.payoutStatus === "Overdue" ? "danger" : "warning"}
        inputType="textarea"
        inputLabel="Note to StayLux Finance Admin (Optional)"
        inputPlaceholder="Add a message or bank transfer reference note..."
        initialValue={
          reminderRow
            ? `Please transfer net payout for ${reminderRow.bookingRef} to our registered bank account.`
            : ""
        }
        required={false}
        confirmLabel="Send Reminder to Admin"
        isSubmitting={isSendingReminder}
        onConfirm={handleConfirmReminder}
      />
    </div>
  );
}
