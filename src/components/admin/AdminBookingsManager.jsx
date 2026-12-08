import { useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  Landmark,
  Lock,
  MessageCircle,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import {
  useUpdateBookingStatusAdminMutation,
  useRejectPaymentProofAdminMutation,
  useMarkBookingRefundedAdminMutation,
  useDeleteBookingAdminMutation,
  useSettleSingleBookingCommissionMutation,
  useReplyPartnerPayoutMessageAdminMutation,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { formatHoldExpiry } from "@/lib/dateUtils";
import { compressImageFile } from "@/lib/imageUtils";
import {
  FilamentBadge,
  FilamentTable,
} from "@/components/portal/FilamentTable";
import ActionPromptDialog from "@/components/portal/ActionPromptDialog";
import AdminGuestSlipUploadDialog from "@/components/admin/AdminGuestSlipUploadDialog";
import PartnerPayoutProofDialog from "@/components/admin/PartnerPayoutProofDialog";
import PayoutCommunicationDialog from "@/components/portal/PayoutCommunicationDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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

const PAYOUT_TONE = {
  Pending_Payment: "neutral",
  Escrow_Held: "info",
  Payable: "warning",
  Overdue: "danger",
  Paid_To_Hotel: "success",
  Voided: "neutral",
};

const VALID_PAYMENT_STATUSES = new Set([
  "Awaiting_Bank_Transfer",
  "Proof_Submitted",
  "Resubmission_Required",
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
  const [whatsappSlipModal, setWhatsappSlipModal] = useState(null);
  const [partnerProofPreview, setPartnerProofPreview] = useState(null);
  const [payoutConfirmTarget, setPayoutConfirmTarget] = useState(null);
  const [chatBookingId, setChatBookingId] = useState(null);
  const [rejectSlipTarget, setRejectSlipTarget] = useState(null);
  const [refundBookingTarget, setRefundBookingTarget] = useState(null);
  const [refundRefInput, setRefundRefInput] = useState("");
  const [refundProofSlip, setRefundProofSlip] = useState("");
  const [copiedRefundBank, setCopiedRefundBank] = useState(false);
  const [refundProofPreview, setRefundProofPreview] = useState(null);
  const [updateBookingStatus, { isLoading: isUpdatingBooking }] =
    useUpdateBookingStatusAdminMutation();
  const [rejectSlip, { isLoading: isRejectingSlip }] =
    useRejectPaymentProofAdminMutation();
  const [settleSinglePayout, { isLoading: isSettlingPayout }] =
    useSettleSingleBookingCommissionMutation();
  const [replyPartnerMsg, { isLoading: isReplyingMsg }] =
    useReplyPartnerPayoutMessageAdminMutation();
  const [markRefunded, { isLoading: isMarkingRefunded }] =
    useMarkBookingRefundedAdminMutation();
  const [deleteBooking, { isLoading: isDeleting }] =
    useDeleteBookingAdminMutation();

  const chatBooking = chatBookingId
    ? bookings.find((b) => b._id === chatBookingId) || null
    : null;

  const handleBookingChange = async (id, patch, bookingObj = null) => {
    const target = bookingObj || bookings.find((b) => b._id === id);
    const wantsConfirm =
      patch.adminConfirmed === true ||
      patch.paymentStatus === "Paid" ||
      patch.status === "Confirmed";

    // If Admin tries to confirm/mark paid without a guest bank slip uploaded yet
    // (e.g. guest sent the slip via WhatsApp), prompt Admin to upload the WhatsApp slip first!
    if (
      wantsConfirm &&
      target &&
      !target.paymentProofImage &&
      !patch.paymentProofImage
    ) {
      setWhatsappSlipModal({ booking: target, confirmOnSave: true });
      return;
    }

    try {
      const res = await updateBookingStatus({ id, ...patch }).unwrap();
      toast.success(res.message || "Booking updated");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update booking");
    }
  };

  const handleSaveAdminWhatsAppSlip = async ({
    paymentProofImage,
    paymentReference,
    paymentProofSource,
    confirmOnSave,
  }) => {
    if (!whatsappSlipModal?.booking) return;
    const b = whatsappSlipModal.booking;
    try {
      const patch = confirmOnSave
        ? {
            paymentProofImage,
            paymentReference,
            paymentProofSource,
            adminConfirmed: true,
            status: "Confirmed",
            paymentStatus: "Paid",
          }
        : {
            paymentProofImage,
            paymentReference,
            paymentProofSource,
          };
      const res = await updateBookingStatus({ id: b._id, ...patch }).unwrap();
      toast.success(
        confirmOnSave
          ? res?.message || "WhatsApp slip uploaded and booking confirmed!"
          : "Guest bank slip saved to Reservations table!"
      );
      setWhatsappSlipModal(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save guest bank slip");
    }
  };

  const handleMarkRefunded = (booking) => {
    setRefundBookingTarget(booking);
    setRefundRefInput(
      `REF-${booking.bookingRef || booking._id.slice(-6)}`
    );
    setRefundProofSlip(booking.refundProofImage || "");
    setCopiedRefundBank(false);
  };

  const handleRefundSlipUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setRefundProofSlip(compressed);
      toast.success("Refund transfer proof attached");
    } catch {
      toast.error("Could not process refund proof image");
    }
  };

  const handleCopyRefundBank = () => {
    const bd = refundBookingTarget?.refundBankDetails;
    if (!bd) return;
    const text = [
      bd.bankName ? `Bank: ${bd.bankName}` : "",
      bd.branchName ? `Branch: ${bd.branchName}` : "",
      bd.accountName ? `Account Holder: ${bd.accountName}` : "",
      bd.accountNumber ? `Account Number: ${bd.accountNumber}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    navigator.clipboard?.writeText(text);
    setCopiedRefundBank(true);
    toast.success("Guest refund bank details copied");
    setTimeout(() => setCopiedRefundBank(false), 2000);
  };

  const handleConfirmRejectSlip = async (reason) => {
    if (!rejectSlipTarget) return;
    try {
      const res = await rejectSlip({
        id: rejectSlipTarget._id,
        reason: reason.trim(),
      }).unwrap();
      toast.success(
        res.message || "Slip rejected. Guest has 12 hours to resubmit."
      );
      setRejectSlipTarget(null);
      setSlipModalBooking(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to request slip resubmission");
    }
  };

  const handleConfirmPartnerPayout = async ({
    payoutReference,
    payoutProofImage,
    payoutProofNote,
  }) => {
    if (!payoutConfirmTarget) return;
    try {
      const res = await settleSinglePayout({
        id: payoutConfirmTarget._id,
        payoutStatus: "Paid_To_Hotel",
        payoutReference,
        payoutProofImage,
        payoutProofNote,
      }).unwrap();
      toast.success(
        res?.message ||
          "Partner payout confirmed with proof and hotel partner notified!"
      );
      setPayoutConfirmTarget(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to confirm partner payout");
    }
  };

  const handleAdminReplyPartner = async (message) => {
    if (!chatBooking) return false;
    try {
      const res = await replyPartnerMsg({
        id: chatBooking._id,
        message,
      }).unwrap();
      toast.success(res?.message || "Reply sent to hotel partner");
      return true;
    } catch (err) {
      toast.error(err?.data?.message || "Failed to send reply");
      return false;
    }
  };

  const handleConfirmRefund = async (e) => {
    e?.preventDefault?.();
    if (!refundBookingTarget) return;
    if (!refundRefInput.trim()) {
      toast.error("Please enter a bank refund transfer reference");
      return;
    }
    try {
      const res = await markRefunded({
        id: refundBookingTarget._id,
        refundReference: refundRefInput.trim(),
        refundProofImage: refundProofSlip || undefined,
      }).unwrap();
      toast.success(res.message || "Refund marked complete");
      setRefundBookingTarget(null);
      setRefundRefInput("");
      setRefundProofSlip("");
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

  const resubmissionCount = bookings.filter(
    (b) =>
      b.paymentStatus === "Resubmission_Required" &&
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
    if (bookingFilter === "Resubmission_Required") {
      return (
        b.paymentStatus === "Resubmission_Required" &&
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
      id: "Resubmission_Required",
      label: "Resubmission (12h)",
      count: resubmissionCount,
      tone: "danger",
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
    { key: "payment", label: "Guest Proof & Payment" },
    { key: "payout", label: "Partner Payout Proof" },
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
                  : b.paymentStatus === "Resubmission_Required"
                  ? `Hello ${b.firstName}! Your bank transfer slip for StayLux booking ${
                      b.bookingRef || b._id
                    } (${b.hotelId?.name || "your hotel"}) could not be verified${
                      b.paymentRejectionReason
                        ? ` (${b.paymentRejectionReason})`
                        : ""
                    }. Please resubmit the correct bank slip in My Bookings or reply here within 12 hours, otherwise the booking will be automatically canceled.`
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
          const isInactiveRow = ["Canceled", "No_Show", "Expired"].includes(
            b.status
          );
          const isCanceledByGuest =
            b.status === "Canceled" && b.canceledBy === "guest";
          const isConfirmedActive =
            (b.adminConfirmed || b.paymentStatus === "Paid") &&
            !isInactiveRow &&
            !["Refund_Pending", "Refunded"].includes(b.refundStatus) &&
            netAmt > 0 &&
            finalAmt > 0;
          const partnerMsgCount =
            (Array.isArray(b.payoutMessages) ? b.payoutMessages.length : 0) ||
            (b.payoutDisputeNote ? 1 : 0);

          const lockedPaymentMeta =
            b.refundStatus === "Refunded"
              ? { label: "Refunded", tone: "success" }
              : b.refundStatus === "Refund_Pending"
              ? { label: "Paid · Refund Due", tone: "danger" }
              : b.paymentStatus === "Paid"
              ? { label: "Paid (Bank Slip)", tone: "success" }
              : { label: "Unpaid / Expired", tone: "neutral" };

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
                  {isCanceledByGuest ? (
                    <FilamentBadge tone={lockedPaymentMeta.tone} icon={Lock}>
                      {lockedPaymentMeta.label}
                    </FilamentBadge>
                  ) : (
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
                        <SelectItem value="Resubmission_Required">
                          Resubmission (12h)
                        </SelectItem>
                        <SelectItem value="Paid">Paid / Verified</SelectItem>
                        <SelectItem value="Refunded">Refunded</SelectItem>
                        <SelectItem value="Expired">Expired</SelectItem>
                      </SelectContent>
                    </Select>
                  )}

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {b.paymentProofImage ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setSlipModalBooking(b)}
                          className="group inline-flex items-center gap-1.5 p-1 pr-2 rounded-lg border border-neutral-200 bg-neutral-50 hover:bg-amber-50 hover:border-amber-300 transition-colors"
                          title="Click to inspect guest bank transfer slip"
                        >
                          <img
                            src={b.paymentProofImage}
                            alt="Guest slip"
                            className="h-7 w-10 object-cover rounded border border-neutral-200"
                          />
                          <span className="text-[10px] font-semibold text-neutral-800 group-hover:text-amber-900 inline-flex items-center gap-1">
                            <Eye className="h-3 w-3" />
                            Inspect Slip
                          </span>
                        </button>
                        {b.paymentProofSource === "admin_whatsapp" && (
                          <span className="text-[9px] font-semibold uppercase tracking-wide bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded">
                            WhatsApp
                          </span>
                        )}
                      </>
                    ) : (
                      !isInactiveRow && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setWhatsappSlipModal({
                              booking: b,
                              confirmOnSave: !b.adminConfirmed,
                            })
                          }
                          className="h-7 px-2 text-[10px] rounded-md border-emerald-300 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100 gap-1"
                          title="Upload bank slip received from guest on WhatsApp"
                        >
                          <Upload className="h-3 w-3" />
                          Upload WhatsApp Slip
                        </Button>
                      )
                    )}
                    {b.paymentReference && (
                      <span
                        className="text-[10px] font-mono bg-sky-50 text-sky-800 border border-sky-200 px-1.5 py-0.5 rounded max-w-[130px] truncate"
                        title={b.paymentReference}
                      >
                        Ref: {b.paymentReference}
                      </span>
                    )}
                    {b.refundStatus === "Refunded" && b.refundProofImage && (
                      <button
                        type="button"
                        onClick={() => setRefundProofPreview(b)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-blue-200 bg-blue-50 text-[10px] font-semibold text-blue-800 hover:bg-blue-100 transition-colors"
                        title="View bank refund proof slip"
                      >
                        <Eye className="h-3 w-3" />
                        Refund Slip
                      </button>
                    )}
                  </div>
                  {b.paymentStatus === "Resubmission_Required" &&
                    !isInactiveRow && (
                      <div className="space-y-0.5">
                        <FilamentBadge tone="danger" icon={AlertTriangle}>
                          Resubmit in 12h
                        </FilamentBadge>
                        {b.paymentExpiresAt && (() => {
                          const exp = formatHoldExpiry(b.paymentExpiresAt);
                          return exp.formatted ? (
                            <p className="text-[10px] text-red-700 flex items-center gap-1">
                              <Clock className="h-2.5 w-2.5 shrink-0" />
                              <span>
                                {exp.formatted} ({exp.remainingLabel})
                              </span>
                            </p>
                          ) : null;
                        })()}
                        {b.paymentRejectionReason && (
                          <p
                            className="text-[10px] text-neutral-500 max-w-[175px] truncate"
                            title={b.paymentRejectionReason}
                          >
                            {b.paymentRejectionReason}
                          </p>
                        )}
                      </div>
                    )}
                  {b.paymentStatus === "Awaiting_Bank_Transfer" &&
                    !isInactiveRow &&
                    b.paymentExpiresAt && (() => {
                      const exp = formatHoldExpiry(b.paymentExpiresAt);
                      return exp.formatted ? (
                        <p className="text-[10px] text-amber-700 flex items-center gap-1">
                          <Clock className="h-2.5 w-2.5 shrink-0" />
                          <span>{exp.remainingLabel || exp.formatted}</span>
                        </p>
                      ) : null;
                    })()}
                </div>
              </td>

              {/* Partner Payout Proof */}
              <td className="px-4 py-3.5 min-w-[185px]">
                <div className="space-y-1.5">
                  <FilamentBadge
                    tone={PAYOUT_TONE[b.payoutStatus] || "neutral"}
                  >
                    {(b.payoutStatus || "Pending_Payment").replace(/_/g, " ")}
                  </FilamentBadge>

                  {b.payoutStatus === "Paid_To_Hotel" ? (
                    <div className="space-y-1">
                      {b.payoutReference && (
                        <p
                          className="text-[10px] font-mono text-emerald-800 truncate max-w-[170px]"
                          title={b.payoutReference}
                        >
                          Ref: {b.payoutReference}
                        </p>
                      )}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {b.payoutProofImage && (
                          <button
                            type="button"
                            onClick={() => setPartnerProofPreview(b)}
                            className="inline-flex items-center gap-1 p-0.5 pr-2 rounded-md border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 transition-colors"
                            title="Inspect payout proof sent to hotel partner"
                          >
                            <img
                              src={b.payoutProofImage}
                              alt="Partner payout proof"
                              className="h-6 w-8 object-cover rounded"
                            />
                            <span className="text-[10px] font-semibold text-emerald-900">
                              Proof
                            </span>
                          </button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setPayoutConfirmTarget(b)}
                          className="h-6 px-1.5 text-[10px] text-neutral-600 hover:text-neutral-900"
                        >
                          Update
                        </Button>
                      </div>
                    </div>
                  ) : isConfirmedActive ? (
                    <div className="space-y-1">
                      {b.payoutDueDate && (
                        <p className="text-[10px] text-neutral-500 tabular-nums">
                          Due: {formatSafeDate(b.payoutDueDate)}
                        </p>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setPayoutConfirmTarget(b)}
                        className="h-7 px-2.5 text-[10px] rounded-md bg-neutral-950 hover:bg-neutral-800 text-white gap-1"
                      >
                        <Landmark className="h-3 w-3" />
                        Confirm Payout + Proof
                      </Button>
                    </div>
                  ) : (
                    <p className="text-[10px] text-neutral-400">
                      Confirm guest payment first
                    </p>
                  )}

                  {partnerMsgCount > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setChatBookingId(b._id)}
                      className="h-6 px-2 text-[10px] rounded border-red-300 bg-red-50 text-red-800 hover:bg-red-100 gap-1"
                    >
                      <MessageSquare className="h-3 w-3" />
                      Partner Msg ({partnerMsgCount})
                    </Button>
                  )}
                </div>
              </td>

              {/* Booking Status */}
              <td className="px-4 py-3.5 min-w-[145px]">
                <div className="space-y-1.5">
                  {isCanceledByGuest ? (
                    <div className="space-y-1">
                      <FilamentBadge tone="danger" icon={Lock}>
                        Canceled by Guest
                      </FilamentBadge>
                      <p className="text-[10px] text-neutral-400">
                        Status locked
                      </p>
                    </div>
                  ) : (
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
                  )}

                  {b.adminConfirmed && !isInactiveRow && (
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
                      <>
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
                        {(b.paymentStatus === "Proof_Submitted" ||
                          b.paymentProofImage ||
                          b.paymentReference) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setRejectSlipTarget(b)}
                            className="h-7 px-2 text-[11px] rounded-md border-amber-300 text-amber-800 hover:bg-amber-50 gap-1"
                            title="Reject wrong slip & give guest 12h to resubmit"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Reject Slip
                          </Button>
                        )}
                      </>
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
              Guest Bank Transfer Slip — {slipModalBooking?.bookingRef}
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="bg-neutral-100 px-2.5 py-1 rounded-md font-medium">
              Guest: {slipModalBooking?.firstName} {slipModalBooking?.lastName}
            </span>
            <span className="bg-neutral-100 px-2.5 py-1 rounded-md font-semibold">
              Amount:{" "}
              {formatPrice(
                Number(
                  slipModalBooking?.finalAmount ?? slipModalBooking?.payment
                ) || 0
              )}
            </span>
            {slipModalBooking?.paymentReference && (
              <span className="font-mono bg-sky-50 text-sky-900 border border-sky-200 px-2.5 py-1 rounded-md">
                Ref: {slipModalBooking.paymentReference}
              </span>
            )}
            {slipModalBooking?.paymentProofSubmittedAt && (
              <span className="text-neutral-500">
                Uploaded:{" "}
                {new Date(
                  slipModalBooking.paymentProofSubmittedAt
                ).toLocaleString()}
              </span>
            )}
          </div>
          {slipModalBooking?.paymentProofImage && (
            <img
              src={slipModalBooking.paymentProofImage}
              alt="Bank transfer slip"
              className="w-full max-h-[60vh] object-contain rounded-xl border"
            />
          )}
          {slipModalBooking &&
            !slipModalBooking.adminConfirmed &&
            !["Canceled", "Expired", "No_Show"].includes(
              slipModalBooking.status
            ) && (
              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setRejectSlipTarget(slipModalBooking)}
                  className="border-red-300 text-red-700 hover:bg-red-50 gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Wrong Slip — Request Resubmission (12h)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    handleBookingChange(slipModalBooking._id, {
                      adminConfirmed: true,
                      status: "Confirmed",
                      paymentStatus: "Paid",
                    });
                    setSlipModalBooking(null);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verify &amp; Confirm Payment
                </Button>
              </div>
            )}
        </DialogContent>
      </Dialog>

      {/* Reject Slip / Request 12h Resubmission Modal */}
      <ActionPromptDialog
        open={Boolean(rejectSlipTarget)}
        onOpenChange={(open) => !open && setRejectSlipTarget(null)}
        title={`Request Slip Resubmission (12h) — ${
          rejectSlipTarget?.bookingRef ||
          rejectSlipTarget?._id?.slice(-6) ||
          ""
        }`}
        description={
          rejectSlipTarget
            ? `Reject the current bank slip for ${rejectSlipTarget.firstName || "guest"} (${
                rejectSlipTarget.hotelId?.name || "StayLux Property"
              }). The guest will be notified to resubmit the correct slip within 12 hours, otherwise the booking will be automatically canceled.`
            : ""
        }
        tone="warning"
        inputType="textarea"
        inputLabel="Reason for Rejection (shown to guest)"
        inputPlaceholder="e.g. Wrong image uploaded / amount does not match booking total / blurry receipt"
        initialValue="The uploaded image does not appear to be a valid bank transfer slip for this booking. Please upload the correct transfer slip within 12 hours."
        required
        confirmLabel="Reject Slip & Start 12h Timer"
        isSubmitting={isRejectingSlip}
        onConfirm={handleConfirmRejectSlip}
      />
      {/* Guest Bank Refund Processing Modal (with Guest Bank Details + Optional Proof Upload) */}
      <Dialog
        open={Boolean(refundBookingTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setRefundBookingTarget(null);
            setRefundProofSlip("");
          }
        }}
      >
        <DialogContent className="max-w-lg rounded-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Process Guest Bank Refund —{" "}
              {refundBookingTarget?.bookingRef ||
                refundBookingTarget?._id?.slice(-6) ||
                ""}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Transfer{" "}
              <strong className="text-neutral-900">
                {formatPrice(
                  refundBookingTarget?.refundAmount ||
                    refundBookingTarget?.finalAmount ||
                    refundBookingTarget?.payment ||
                    0
                )}
              </strong>{" "}
              to{" "}
              <strong>
                {refundBookingTarget?.firstName} {refundBookingTarget?.lastName}
              </strong>
              , then record the refund reference and optional bank transfer slip
              below.
            </DialogDescription>
          </DialogHeader>

          {refundBookingTarget?.refundBankDetails?.accountNumber && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-blue-950">
                  Guest Bank Account Details
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleCopyRefundBank}
                  className="h-7 px-2 text-[11px] bg-white gap-1"
                >
                  {copiedRefundBank ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
              <p className="text-blue-950">
                <strong>Bank:</strong>{" "}
                {refundBookingTarget.refundBankDetails.bankName}
                {refundBookingTarget.refundBankDetails.branchName
                  ? ` (${refundBookingTarget.refundBankDetails.branchName})`
                  : ""}
              </p>
              <p className="text-blue-950">
                <strong>Account Holder:</strong>{" "}
                {refundBookingTarget.refundBankDetails.accountName}
              </p>
              <p className="text-blue-950">
                <strong>Account Number:</strong>{" "}
                <span className="font-mono font-bold">
                  {refundBookingTarget.refundBankDetails.accountNumber}
                </span>
              </p>
            </div>
          )}

          {refundBookingTarget?.refundReason && (
            <div className="rounded-xl border bg-neutral-50 px-3 py-2 text-xs text-neutral-700">
              <strong>Guest Refund Note:</strong>{" "}
              {refundBookingTarget.refundReason}
            </div>
          )}

          <form onSubmit={handleConfirmRefund} className="space-y-3">
            <div>
              <label className="text-xs font-semibold block mb-1">
                Bank Refund Transfer Reference *
              </label>
              <Input
                required
                value={refundRefInput}
                onChange={(e) => setRefundRefInput(e.target.value)}
                placeholder="REF-SLX-2612-1234"
              />
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">
                Refund Transfer Proof Slip (Optional — shown to guest)
              </label>
              <label className="flex items-center justify-center gap-2 h-10 px-3 rounded-lg border border-dashed border-blue-300 bg-blue-50/40 text-xs font-medium text-neutral-800 hover:bg-blue-50 cursor-pointer">
                <Upload className="h-4 w-4 text-blue-600" />
                <span>
                  {refundProofSlip
                    ? "Refund Proof Slip Ready ✓ (Click to Change)"
                    : "Upload Bank Refund Receipt Image"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleRefundSlipUpload}
                  className="hidden"
                />
              </label>
              {refundProofSlip && (
                <div className="mt-2 flex items-center gap-3 p-2 rounded-lg border bg-neutral-50">
                  <img
                    src={refundProofSlip}
                    alt="Refund proof preview"
                    className="h-12 w-16 object-cover rounded border"
                  />
                  <span className="text-xs text-neutral-600 flex-1">
                    Refund receipt attached.
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setRefundProofSlip("")}
                    className="h-7 text-xs text-red-600 hover:text-red-700"
                  >
                    Remove
                  </Button>
                </div>
              )}
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRefundBookingTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isMarkingRefunded}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isMarkingRefunded ? "Saving..." : "Confirm Refund Sent"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Refund Proof Slip Preview Lightbox */}
      <Dialog
        open={Boolean(refundProofPreview)}
        onOpenChange={(v) => !v && setRefundProofPreview(null)}
      >
        <DialogContent className="max-w-xl rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              Guest Bank Refund Slip — {refundProofPreview?.bookingRef}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Refunded {formatPrice(Number(refundProofPreview?.refundAmount) || 0)}
              {refundProofPreview?.refundReference
                ? ` · Ref: ${refundProofPreview.refundReference}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          {refundProofPreview?.refundProofImage && (
            <img
              src={refundProofPreview.refundProofImage}
              alt="Guest bank refund proof slip"
              className="w-full max-h-[60vh] object-contain rounded-xl border"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Admin Manual WhatsApp Bank Slip Upload & Confirmation Modal */}
      <AdminGuestSlipUploadDialog
        open={Boolean(whatsappSlipModal)}
        onOpenChange={(open) => !open && setWhatsappSlipModal(null)}
        booking={whatsappSlipModal?.booking}
        amountFormatted={
          whatsappSlipModal?.booking
            ? formatPrice(
                Number(
                  whatsappSlipModal.booking.finalAmount ??
                    whatsappSlipModal.booking.payment
                ) || 0
              )
            : ""
        }
        confirmOnSave={Boolean(whatsappSlipModal?.confirmOnSave)}
        isSubmitting={isUpdatingBooking}
        onSubmit={handleSaveAdminWhatsAppSlip}
      />

      {/* Admin -> Hotel Partner Payout Confirmation WITH Proof Modal */}
      <PartnerPayoutProofDialog
        open={Boolean(payoutConfirmTarget)}
        onOpenChange={(open) => !open && setPayoutConfirmTarget(null)}
        title={
          payoutConfirmTarget?.payoutStatus === "Paid_To_Hotel"
            ? `Update Partner Payout Proof — ${payoutConfirmTarget?.bookingRef}`
            : `Confirm Payment to Hotel Partner — ${payoutConfirmTarget?.bookingRef}`
        }
        description={
          payoutConfirmTarget
            ? `Upload your bank transfer proof slip for ${
                payoutConfirmTarget.hotelId?.name || "this property"
              }. The hotel partner will automatically receive an email and can view this proof in their dashboard.`
            : ""
        }
        hotelName={payoutConfirmTarget?.hotelId?.name}
        netAmountFormatted={
          payoutConfirmTarget
            ? formatPrice(Number(payoutConfirmTarget.hotelNetAmount) || 0)
            : ""
        }
        bankDetails={
          payoutConfirmTarget?.partnerPayoutBankDetails ||
          payoutConfirmTarget?.hotelId?.payoutBankDetails
        }
        defaultReference={
          payoutConfirmTarget?.payoutReference ||
          (payoutConfirmTarget
            ? `PAYOUT-${
                payoutConfirmTarget.bookingRef ||
                payoutConfirmTarget._id.slice(-6)
              }`
            : "")
        }
        existingProofImage={payoutConfirmTarget?.payoutProofImage || ""}
        existingNote={payoutConfirmTarget?.payoutProofNote || ""}
        isSubmitting={isSettlingPayout}
        onSubmit={handleConfirmPartnerPayout}
      />

      {/* Admin -> Partner Payout Proof Preview Lightbox */}
      <Dialog
        open={Boolean(partnerProofPreview)}
        onOpenChange={(v) => !v && setPartnerProofPreview(null)}
      >
        <DialogContent className="max-w-2xl rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              Partner Payout Proof — {partnerProofPreview?.bookingRef}
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="bg-emerald-50 text-emerald-900 border border-emerald-200 px-2.5 py-1 rounded-md font-semibold">
              Paid to {partnerProofPreview?.hotelId?.name}:{" "}
              {formatPrice(Number(partnerProofPreview?.hotelNetAmount) || 0)}
            </span>
            {partnerProofPreview?.payoutReference && (
              <span className="font-mono bg-neutral-100 px-2.5 py-1 rounded-md">
                Ref: {partnerProofPreview.payoutReference}
              </span>
            )}
            {partnerProofPreview?.payoutPaidAt && (
              <span className="text-neutral-500">
                Sent:{" "}
                {new Date(partnerProofPreview.payoutPaidAt).toLocaleString()}
              </span>
            )}
          </div>
          {partnerProofPreview?.payoutProofNote && (
            <p className="text-xs bg-neutral-50 border rounded-lg px-3 py-2 text-neutral-700">
              <strong>Note:</strong> {partnerProofPreview.payoutProofNote}
            </p>
          )}
          {partnerProofPreview?.payoutProofImage && (
            <img
              src={partnerProofPreview.payoutProofImage}
              alt="Partner payout transfer proof"
              className="w-full max-h-[60vh] object-contain rounded-xl border"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Partner Late-Payment Communication Thread (Admin Side) */}
      <PayoutCommunicationDialog
        open={Boolean(chatBooking)}
        onOpenChange={(open) => !open && setChatBookingId(null)}
        role="admin"
        booking={chatBooking}
        netAmountFormatted={
          chatBooking
            ? formatPrice(Number(chatBooking.hotelNetAmount) || 0)
            : ""
        }
        isSending={isReplyingMsg}
        onSendMessage={handleAdminReplyPartner}
      />
    </>
  );
}
