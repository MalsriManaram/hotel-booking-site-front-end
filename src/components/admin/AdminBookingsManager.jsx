import { useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  Eye,
  MessageCircle,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  useUpdateBookingStatusAdminMutation,
  useMarkBookingRefundedAdminMutation,
  useDeleteBookingAdminMutation,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import {
  FilamentBadge,
  FilamentTable,
} from "@/components/portal/FilamentTable";
import ActionPromptDialog from "@/components/portal/ActionPromptDialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const VALID_PAYMENT_STATUSES = new Set([
  "Awaiting_Bank_Transfer",
  "Proof_Submitted",
  "Paid",
  "Refunded",
  "Expired",
]);

const VALID_BOOKING_STATUSES = new Set([
  "Pending_Payment",
  "Confirmed",
  "Checked_In",
  "Completed",
  "Canceled",
  "No_Show",
  "Expired",
]);

function normalizeSelectPaymentStatus(val) {
  if (VALID_PAYMENT_STATUSES.has(val)) return val;
  return "Awaiting_Bank_Transfer";
}

function normalizeSelectBookingStatus(val) {
  if (VALID_BOOKING_STATUSES.has(val)) return val;
  if (val === "Ongoing") return "Checked_In";
  if (val === "Pending_Confirmation") return "Pending_Payment";
  return "Pending_Payment";
}

function formatSafeDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
}

export default function AdminBookingsManager({
  bookings = [],
  isLoading,
  isError,
  onRetry,
}) {
  const { formatPrice } = useCurrency();
  const [bookingFilter, setBookingFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [slipModalBooking, setSlipModalBooking] = useState(null);
  const [refundBookingTarget, setRefundBookingTarget] = useState(null);
  const [updateBookingStatus] = useUpdateBookingStatusAdminMutation();
  const [markRefunded, { isLoading: isMarkingRefunded }] =
    useMarkBookingRefundedAdminMutation();
  const [deleteBooking, { isLoading: isDeleting }] =
    useDeleteBookingAdminMutation();

  const handleBookingChange = async (id, patch) => {
    try {
      const res = await updateBookingStatus({ id, ...patch }).unwrap();
      toast.success(res.message || "Booking updated");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update booking");
    }
  };

  const handleMarkRefunded = (booking) => {
    setRefundBookingTarget(booking);
  };

  const handleConfirmRefund = async (ref) => {
    if (!refundBookingTarget) return;
    try {
      const res = await markRefunded({
        id: refundBookingTarget._id,
        refundReference: ref.trim(),
      }).unwrap();
      toast.success(res.message || "Refund marked complete");
      setRefundBookingTarget(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to mark refund sent");
    }
  };

  const handleDeleteBooking = async (booking) => {
    try {
      const res = await deleteBooking(booking._id).unwrap();
      toast.success(
        res?.message ||
          `Reservation ${booking.bookingRef || booking._id.slice(-6)} deleted`
      );
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete reservation");
    }
  };

  const proofSubmittedCount = bookings.filter(
    (b) =>
      b.paymentStatus === "Proof_Submitted" &&
      !["Canceled", "Expired", "No_Show"].includes(b.status)
  ).length;

  const awaitingTransferCount = bookings.filter(
    (b) =>
      ["Pending_Payment", "Pending_Confirmation"].includes(b.status) &&
      b.paymentStatus !== "Paid"
  ).length;

  const pendingRefundsCount = bookings.filter(
    (b) => b.refundStatus === "Refund_Pending"
  ).length;

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredBookings = bookings.filter((b) => {
    if (normalizedSearch) {
      const haystack = [
        b.bookingRef,
        b.firstName,
        b.lastName,
        b.email,
        b.phone,
        b.hotelId?.name,
        b.roomName,
        b.paymentReference,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(normalizedSearch)) return false;
    }

    if (bookingFilter === "ALL") return true;
    if (bookingFilter === "Proof_Submitted") {
      return (
        b.paymentStatus === "Proof_Submitted" &&
        !["Canceled", "Expired", "No_Show"].includes(b.status)
      );
    }
    if (bookingFilter === "Pending_Payment") {
      return (
        ["Pending_Payment", "Pending_Confirmation"].includes(b.status) &&
        b.paymentStatus !== "Paid"
      );
    }
    if (bookingFilter === "Refund_Pending") {
      return b.refundStatus === "Refund_Pending";
    }
    if (bookingFilter === "Canceled") {
      return ["Canceled", "No_Show", "Expired"].includes(b.status);
    }
    return b.status === bookingFilter;
  });

  const tabs = [
    { id: "ALL", label: "All", count: bookings.length },
    {
      id: "Proof_Submitted",
      label: "Proof Submitted",
      count: proofSubmittedCount,
      tone: "info",
    },
    {
      id: "Pending_Payment",
      label: "Awaiting Transfer",
      count: awaitingTransferCount,
      tone: "warning",
    },
    { id: "Confirmed", label: "Confirmed" },
    {
      id: "Refund_Pending",
      label: "Pending Refunds",
      count: pendingRefundsCount,
      tone: "danger",
    },
    { id: "Completed", label: "Completed" },
    { id: "Canceled", label: "Canceled / Expired" },
  ];

  const columns = [
    { key: "ref", label: "Ref & Property" },
    { key: "guest", label: "Guest & Stay" },
    { key: "finance", label: "Financial Split" },
    { key: "payment", label: "Payment Verification" },
    { key: "status", label: "Booking Status" },
    { key: "actions", label: "Actions", align: "right" },
  ];

  return (
    <>
      <FilamentTable
        title="Reservations Ledger"
        description="Verify bank transfer proofs, update reservation lifecycles, process eligible refunds, or delete test records."
        tabs={tabs}
        activeTab={bookingFilter}
        onTabChange={setBookingFilter}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search ref, guest, email, or hotel..."
        columns={columns}
        rows={filteredBookings}
        isLoading={isLoading}
        isError={isError}
        errorMessage="Could not load reservations from the server."
        onRetry={onRetry}
        emptyTitle="No reservations found"
        emptyDescription={
          searchTerm.trim()
            ? `No reservations matched "${searchTerm.trim()}".`
            : "No reservations match the selected filter."
        }
        renderRow={(b) => {
          const guestPhone = (b.phone || "").replace(/[^0-9]/g, "");
          const replyGuestWa = guestPhone
            ? `https://wa.me/${guestPhone}?text=${encodeURIComponent(
                b.adminConfirmed
                  ? `Hello ${b.firstName}! Your StayLux bank transfer has been verified and booking ${
                      b.bookingRef || b._id
                    } at ${
                      b.hotelId?.name || "your hotel"
                    } (${formatSafeDate(b.arrivalDate)} - ${formatSafeDate(
                      b.departureDate
                    )}) is CONFIRMED. Your official voucher is ready in My Bookings!`
                  : `Hello ${b.firstName}! Regarding your StayLux bank transfer reservation (${
                      b.bookingRef || b._id
                    }) at ${
                      b.hotelId?.name || "our property"
                    } — please share your transfer slip so we can confirm your booking.`
              )}`
            : null;

          const finalAmt = Number(b.finalAmount ?? b.payment) || 0;
          const commAmt = Number(b.commissionAmount) || 0;
          const netAmt = Number(b.hotelNetAmount ?? finalAmt - commAmt) || 0;

          return (
            <>
              {/* Ref & Property */}
              <td className="px-4 py-3.5 min-w-[200px]">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-[11px] font-bold bg-neutral-100 border border-neutral-200 text-neutral-800 px-1.5 py-0.5 rounded">
                      {b.bookingRef || b._id.slice(-6)}
                    </span>
                    {b.refundStatus === "Refund_Pending" && (
                      <FilamentBadge tone="danger">Refund Due</FilamentBadge>
                    )}
                    {b.refundStatus === "Refunded" && (
                      <FilamentBadge tone="success">Refunded</FilamentBadge>
                    )}
                  </div>
                  <p className="font-semibold text-neutral-950 truncate max-w-[210px]">
                    {b.hotelId?.name || "Deleted Property"}
                  </p>
                  <p className="text-[11px] text-neutral-500 capitalize">
                    {b.roomsCount || 1} × {b.roomName || b.roomType}
                  </p>
                </div>
              </td>

              {/* Guest & Stay */}
              <td className="px-4 py-3.5 min-w-[195px]">
                <p className="font-medium text-neutral-900">
                  {b.firstName} {b.lastName}
                </p>
                <p className="text-[11px] text-neutral-500 truncate max-w-[195px]">
                  {b.email || b.phone || "No contact info"}
                </p>
                <p className="text-[11px] text-neutral-600 mt-0.5 tabular-nums whitespace-nowrap">
                  {formatSafeDate(b.arrivalDate)} → {formatSafeDate(b.departureDate)}
                </p>
                <p className="text-[10px] text-neutral-400">
                  {b.adults || 1} Adults, {b.children || 0} Children
                </p>
              </td>

              {/* Financial Split */}
              <td className="px-4 py-3.5 whitespace-nowrap">
                <p className="font-bold text-neutral-950 tabular-nums">
                  {formatPrice(finalAmt)}
                </p>
                <p className="text-[11px] text-violet-700 tabular-nums">
                  Cut ({b.commissionRate ?? 10}%): {formatPrice(commAmt)}
                </p>
                <p className="text-[11px] text-emerald-700 font-semibold tabular-nums">
                  Net: {formatPrice(netAmt)}
                </p>
                {b.refundStatus === "Refund_Pending" &&
                  b.refundBankDetails?.accountNumber && (
                    <p
                      className="text-[10px] text-red-700 font-mono mt-1 max-w-[180px] truncate"
                      title={`${b.refundBankDetails.bankName} • ${b.refundBankDetails.accountName} • ${b.refundBankDetails.accountNumber}`}
                    >
                      Refund: {b.refundBankDetails.bankName} ·{" "}
                      {b.refundBankDetails.accountNumber}
                    </p>
                  )}
              </td>

              {/* Payment Verification */}
              <td className="px-4 py-3.5 min-w-[185px]">
                <div className="space-y-1.5">
                  <Select
                    value={normalizeSelectPaymentStatus(b.paymentStatus)}
                    onValueChange={(val) =>
                      handleBookingChange(b._id, { paymentStatus: val })
                    }
                  >
                    <SelectTrigger className="w-40 h-8 text-[11px] bg-white rounded-md">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Awaiting_Bank_Transfer">
                        Awaiting Transfer
                      </SelectItem>
                      <SelectItem value="Proof_Submitted">
                        Proof Submitted
                      </SelectItem>
                      <SelectItem value="Paid">Paid / Verified</SelectItem>
                      <SelectItem value="Refunded">Refunded</SelectItem>
                      <SelectItem value="Expired">Expired</SelectItem>
                    </SelectContent>
                  </Select>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {b.paymentReference && (
                      <span
                        className="text-[10px] font-mono bg-sky-50 text-sky-800 border border-sky-200 px-1.5 py-0.5 rounded max-w-[120px] truncate"
                        title={b.paymentReference}
                      >
                        {b.paymentReference}
                      </span>
                    )}
                    {b.paymentProofImage && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setSlipModalBooking(b)}
                        className="h-6 px-2 text-[10px] rounded gap-1"
                      >
                        <Eye className="h-3 w-3" />
                        Slip
                      </Button>
                    )}
                  </div>
                </div>
              </td>

              {/* Booking Status */}
              <td className="px-4 py-3.5 min-w-[145px]">
                <div className="space-y-1.5">
                  <Select
                    value={normalizeSelectBookingStatus(b.status)}
                    onValueChange={(val) =>
                      handleBookingChange(b._id, { status: val })
                    }
                  >
                    <SelectTrigger className="w-36 h-8 text-[11px] bg-white rounded-md">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Pending_Payment">
                        Pending Payment
                      </SelectItem>
                      <SelectItem value="Confirmed">Confirmed</SelectItem>
                      <SelectItem value="Checked_In">Checked In</SelectItem>
                      <SelectItem value="Completed">Completed</SelectItem>
                      <SelectItem value="Canceled">Canceled</SelectItem>
                      <SelectItem value="No_Show">No-Show</SelectItem>
                      <SelectItem value="Expired">Expired</SelectItem>
                    </SelectContent>
                  </Select>

                  {b.adminConfirmed && (
                    <FilamentBadge tone="success" icon={CheckCircle2}>
                      Verified
                    </FilamentBadge>
                  )}
                </div>
              </td>

              {/* Actions */}
              <td className="px-4 py-3.5 text-right whitespace-nowrap">
                <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                  {!b.adminConfirmed &&
                    !["Canceled", "No_Show", "Expired"].includes(b.status) && (
                      <Button
                        size="sm"
                        onClick={() =>
                          handleBookingChange(b._id, {
                            adminConfirmed: true,
                            status: "Confirmed",
                            paymentStatus: "Paid",
                          })
                        }
                        className="h-7 px-2.5 text-[11px] rounded-md bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Verify
                      </Button>
                    )}

                  {b.refundStatus === "Refund_Pending" && (
                    <Button
                      size="sm"
                      onClick={() => handleMarkRefunded(b)}
                      className="h-7 px-2.5 text-[11px] rounded-md bg-blue-600 hover:bg-blue-700 text-white gap-1"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Refunded
                    </Button>
                  )}

                  {replyGuestWa && (
                    <Button
                      size="sm"
                      variant="ghost"
                      asChild
                      className="h-7 w-7 p-0 rounded-md text-emerald-700 hover:bg-emerald-50"
                      title="Message guest on WhatsApp"
                    >
                      <a
                        href={replyGuestWa}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                  )}

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isDeleting}
                        className="h-7 w-7 p-0 rounded-md text-red-600 hover:bg-red-50 hover:text-red-700"
                        title="Delete reservation permanently"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Delete Reservation{" "}
                          {b.bookingRef || b._id.slice(-6)}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete the reservation for{" "}
                          <strong>
                            {b.firstName} {b.lastName}
                          </strong>{" "}
                          at{" "}
                          <strong>{b.hotelId?.name || "this property"}</strong>.
                          Any held room dates will be immediately freed and this
                          record cannot be recovered.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDeleteBooking(b)}
                          className="bg-red-600 hover:bg-red-700 text-white"
                        >
                          Delete Reservation
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </td>
            </>
          );
        }}
      />

      {/* Bank Slip Image Preview Lightbox */}
      <Dialog
        open={Boolean(slipModalBooking)}
        onOpenChange={(v) => !v && setSlipModalBooking(null)}
      >
        <DialogContent className="max-w-2xl rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              Bank Transfer Slip — {slipModalBooking?.bookingRef}
            </DialogTitle>
          </DialogHeader>
          {slipModalBooking?.paymentReference && (
            <p className="text-xs font-mono bg-neutral-100 px-3 py-1.5 rounded-lg">
              Reference: {slipModalBooking.paymentReference}
            </p>
          )}
          {slipModalBooking?.paymentProofImage && (
            <img
              src={slipModalBooking.paymentProofImage}
              alt="Bank transfer slip"
              className="w-full max-h-[65vh] object-contain rounded-xl border"
            />
          )}
        </DialogContent>
      </Dialog>
      {/* Refund Transfer Reference Modal */}
      <ActionPromptDialog
        open={Boolean(refundBookingTarget)}
        onOpenChange={(open) => !open && setRefundBookingTarget(null)}
        title={`Mark Refund Sent — ${
          refundBookingTarget?.bookingRef ||
          refundBookingTarget?._id?.slice(-6) ||
          ""
        }`}
        description={
          refundBookingTarget
            ? `Record the bank refund reference for ${formatPrice(
                refundBookingTarget.refundAmount ||
                  refundBookingTarget.finalAmount ||
                  refundBookingTarget.payment ||
                  0
              )} refunded to ${refundBookingTarget.firstName || "guest"}.`
            : ""
        }
        tone="success"
        inputType="text"
        inputLabel="Bank Refund Reference"
        inputPlaceholder="REF-SLX-2612-1234"
        initialValue={
          refundBookingTarget
            ? `REF-${
                refundBookingTarget.bookingRef ||
                refundBookingTarget._id.slice(-6)
              }`
            : ""
        }
        required
        confirmLabel="Confirm Refund Sent"
        isSubmitting={isMarkingRefunded}
        onConfirm={handleConfirmRefund}
      />
    </>
  );
}
