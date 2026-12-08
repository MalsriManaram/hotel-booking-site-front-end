import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  useGetBookingsbyUserIdQuery,
  useCancelBookingMutation,
  useRequestBookingRefundMutation,
  useDeleteOldBookingUserMutation,
  useSubmitPaymentProofMutation,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { compressImageFile } from "@/lib/imageUtils";
import { formatHoldExpiry } from "@/lib/dateUtils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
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
import { useUser } from "@clerk/clerk-react";
import { FaMapMarkerAlt, FaBed, FaWhatsapp } from "react-icons/fa";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Building2,
  Calendar,
  Clock,
  Eye,
  Lock,
  Printer,
  RotateCcw,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatShortDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
};

const getBookingStatusMeta = (booking) => {
  const status = booking.status;
  const paymentStatus = booking.paymentStatus;

  if (["Canceled", "No_Show", "Expired"].includes(status)) {
    if (booking.refundStatus === "Refund_Pending") {
      return {
        label: "Canceled · Refund Pending",
        className:
          "bg-sky-50 text-sky-800 border border-sky-200 hover:bg-sky-50",
      };
    }
    if (booking.refundStatus === "Refunded") {
      return {
        label: "Canceled · Refunded",
        className:
          "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-50",
      };
    }
    return {
      label: status === "No_Show" ? "No-Show" : status,
      className:
        "bg-red-50 text-red-700 border border-red-200 hover:bg-red-50",
    };
  }
  if (status === "Completed") {
    return {
      label: "Completed",
      className:
        "bg-neutral-100 text-neutral-700 border border-neutral-200 hover:bg-neutral-100",
    };
  }
  if (paymentStatus === "Resubmission_Required") {
    return {
      label: "Resubmit Slip (12h)",
      className:
        "bg-red-100 text-red-800 border border-red-200 hover:bg-red-100",
    };
  }
  if (paymentStatus === "Proof_Submitted" && !booking.adminConfirmed) {
    return {
      label: "Slip Under Review",
      className:
        "bg-sky-50 text-sky-800 border border-sky-200 hover:bg-sky-50",
    };
  }
  if (
    ["Pending_Payment", "Pending_Confirmation"].includes(status) &&
    paymentStatus !== "Paid"
  ) {
    return {
      label: "Awaiting Transfer",
      className:
        "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-50",
    };
  }
  if (["Confirmed", "Ongoing", "Checked_In"].includes(status)) {
    return {
      label:
        status === "Checked_In"
          ? "Checked In · Paid"
          : "Confirmed · Paid",
      className:
        "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-50",
    };
  }
  return {
    label: String(status || "Pending").replace(/_/g, " "),
    className:
      "bg-neutral-100 text-neutral-700 border border-neutral-200 hover:bg-neutral-100",
  };
};

const MyBookings = () => {
  const { user } = useUser();
  const userId = user?.id;
  const { formatPrice } = useCurrency();

  const { data, isLoading } = useGetBookingsbyUserIdQuery(userId, {
    skip: !userId,
  });
  const [cancelBooking, { isLoading: isCanceling }] = useCancelBookingMutation();
  const [requestRefund, { isLoading: isRequestingRefund }] =
    useRequestBookingRefundMutation();
  const [deleteOldBooking, { isLoading: isDeletingOld }] =
    useDeleteOldBookingUserMutation();
  const [submitProof, { isLoading: isUploadingProof }] =
    useSubmitPaymentProofMutation();

  const bookings = data?.bookings || [];
  const bankDetails = data?.bankDetails || {};
  const holdHours = Number(data?.paymentHoldHours ?? 12);
  const freeCancelDays = Number(data?.freeCancellationDays ?? 7);
  const adminWhatsappDigits = data?.adminWhatsappDigits || "";

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Bank transfer proof modal state
  const [proofBooking, setProofBooking] = useState(null);
  const [proofRef, setProofRef] = useState("");
  const [proofSlip, setProofSlip] = useState("");
  const [viewSlipBooking, setViewSlipBooking] = useState(null);
  const [viewRefundSlipBooking, setViewRefundSlipBooking] = useState(null);

  // Cancellation modal state (unpaid / no-slip bookings)
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");

  // Dedicated Refund Request modal state (strictly for verified bank-slip paid bookings)
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundReasonInput, setRefundReasonInput] = useState("");
  const [refundBank, setRefundBank] = useState({
    bankName: "",
    branchName: "",
    accountName: "",
    accountNumber: "",
  });

  const handleOpenProofModal = (booking) => {
    setProofBooking(booking);
    setProofRef(
      booking.paymentStatus === "Resubmission_Required"
        ? ""
        : booking.paymentReference || ""
    );
    setProofSlip("");
  };

  const handleSlipFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setProofSlip(compressed);
      toast.success("Bank slip attached");
    } catch {
      toast.error("Could not process bank slip image");
    }
  };

  const handleSubmitProof = async (e) => {
    e.preventDefault();
    if (!proofBooking) return;
    if (!proofSlip) {
      toast.error(
        "Bank transfer slip image is required. Please upload a photo or screenshot of your payment receipt."
      );
      return;
    }
    try {
      const res = await submitProof({
        id: proofBooking._id,
        paymentReference: proofRef.trim(),
        paymentProofImage: proofSlip,
      }).unwrap();
      toast.success(
        res?.message ||
          "Bank transfer proof submitted! StayLux Admin will confirm shortly."
      );
      setProofBooking(null);
      setProofSlip("");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to submit payment proof");
    }
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancelTarget) return;
    const isPaidWithSlip =
      (cancelTarget.paymentStatus === "Paid" || cancelTarget.adminConfirmed) &&
      Boolean(cancelTarget.paymentProofImage) &&
      Number(cancelTarget.finalAmount ?? cancelTarget.payment) > 0;

    if (
      isPaidWithSlip &&
      (!refundBank.bankName.trim() ||
        !refundBank.accountName.trim() ||
        !refundBank.accountNumber.trim())
    ) {
      toast.error(
        "Please enter your Bank Name, Account Holder Name, and Account Number for your refund."
      );
      return;
    }

    try {
      const res = await cancelBooking({
        bookingId: cancelTarget._id,
        reason: cancelReason.trim(),
        refundBankDetails: isPaidWithSlip ? refundBank : undefined,
      }).unwrap();
      toast.success(res.message || "Booking canceled");
      setCancelTarget(null);
      setCancelReason("");
      setRefundBank({
        bankName: "",
        branchName: "",
        accountName: "",
        accountNumber: "",
      });
    } catch (err) {
      toast.error(err?.data?.message || "Failed to cancel booking");
    }
  };

  const handleOpenRefundModal = (booking) => {
    setRefundTarget(booking);
    setRefundReasonInput(booking.refundReason || "");
    setRefundBank({
      bankName: booking.refundBankDetails?.bankName || "",
      branchName: booking.refundBankDetails?.branchName || "",
      accountName: booking.refundBankDetails?.accountName || "",
      accountNumber: booking.refundBankDetails?.accountNumber || "",
    });
  };

  const handleSubmitRefundRequest = async (e) => {
    e.preventDefault();
    if (!refundTarget) return;
    if (
      !refundBank.bankName.trim() ||
      !refundBank.accountName.trim() ||
      !refundBank.accountNumber.trim()
    ) {
      toast.error(
        "Please enter your Bank Name, Account Holder Name, and Account Number so StayLux Admin can transfer your refund."
      );
      return;
    }
    try {
      const res = await requestRefund({
        id: refundTarget._id,
        refundBankDetails: refundBank,
        reason: refundReasonInput.trim(),
      }).unwrap();
      toast.success(
        res?.message ||
          "Refund request submitted! StayLux Admin will process your transfer shortly."
      );
      setRefundTarget(null);
      setRefundReasonInput("");
      setRefundBank({
        bankName: "",
        branchName: "",
        accountName: "",
        accountNumber: "",
      });
    } catch (err) {
      toast.error(err?.data?.message || "Could not submit refund request");
    }
  };

  const handleDeleteOldBooking = async (booking) => {
    try {
      const res = await deleteOldBooking(booking._id).unwrap();
      toast.success(res?.message || "Old booking removed from your history");
    } catch (err) {
      toast.error(err?.data?.message || "Could not remove booking");
    }
  };

  const handlePrintVoucher = (booking) => {
    const win = window.open(
      "",
      "_blank",
      "noopener,noreferrer,width=720,height=680"
    );
    if (!win) return;
    const refText = escapeHtml(booking.bookingRef || booking._id);
    const hotelName = escapeHtml(booking?.hotelId?.name || "StayLux Property");
    const hotelLoc = escapeHtml(booking?.hotelId?.location || "");
    const guestName = escapeHtml(
      `${booking.firstName || ""} ${booking.lastName || ""}`.trim()
    );
    const guestEmail = escapeHtml(booking.email || "");
    const roomLabel = escapeHtml(
      `${booking.roomsCount || 1} × ${(
        booking.roomName ||
        booking.roomType ||
        ""
      ).toUpperCase()}`
    );
    const adults = escapeHtml(booking.adults ?? 1);
    const children = escapeHtml(booking.children ?? 0);
    const checkIn = escapeHtml(new Date(booking.arrivalDate).toDateString());
    const checkOut = escapeHtml(new Date(booking.departureDate).toDateString());
    const totalPay = escapeHtml(booking.finalAmount ?? booking.payment ?? 0);
    const statusText = escapeHtml(
      `${booking.status || ""} (${(booking.paymentStatus || "").replace(/_/g, " ")})`
    );
    const adminConfirmation = booking.adminConfirmed
      ? "Verified & Confirmed by StayLux Admin (Loyalty Points Credited)"
      : "Pending StayLux Admin Bank Transfer Verification";

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>StayLux Booking Voucher - ${refText}</title>
          <style>
            body { font-family: system-ui, sans-serif; padding: 32px; color: #111827; }
            .box { border: 2px solid #111827; border-radius: 14px; padding: 24px; }
            h1 { margin: 0 0 4px; }
            .muted { color: #6b7280; font-size: 14px; }
            .row { margin: 10px 0; }
          </style>
        </head>
        <body>
          <div class="box">
            <h1>StayLux Reservation Voucher</h1>
            <p class="muted">Reference: ${refText}</p>
            <hr />
            <div class="row"><strong>Property:</strong> ${hotelName}${hotelLoc ? ` (${hotelLoc})` : ""}</div>
            <div class="row"><strong>Guest:</strong> ${guestName}${guestEmail ? ` (${guestEmail})` : ""}</div>
            <div class="row"><strong>Room:</strong> ${roomLabel}</div>
            <div class="row"><strong>Guests:</strong> ${adults} Adults, ${children} Children</div>
            <div class="row"><strong>Check-In:</strong> ${checkIn}</div>
            <div class="row"><strong>Check-Out:</strong> ${checkOut}</div>
            <div class="row"><strong>Total Amount:</strong> $${totalPay} USD (Bank Transfer)</div>
            <div class="row"><strong>Status:</strong> ${statusText}</div>
            <div class="row"><strong>Admin Verification:</strong> ${escapeHtml(adminConfirmation)}</div>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const categorizedBookings = {
    Active: [],
    Completed: [],
    Canceled: [],
  };

  bookings.forEach((booking) => {
    if (
      [
        "Pending_Payment",
        "Pending_Confirmation",
        "Confirmed",
        "Checked_In",
        "Ongoing",
      ].includes(booking.status)
    ) {
      categorizedBookings.Active.push(booking);
    } else if (booking.status === "Completed") {
      categorizedBookings.Completed.push(booking);
    } else {
      categorizedBookings.Canceled.push(booking);
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-6 py-4">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-44 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {["Active", "Completed", "Canceled"].map((group) => (
        <section key={group} className="space-y-3.5">
          <div className="flex items-center gap-2.5">
            <h3 className="text-lg sm:text-xl font-bold text-neutral-950">
              {group === "Active"
                ? "Upcoming & Pending Payment"
                : group === "Canceled"
                ? "Canceled & Expired"
                : "Completed"}{" "}
              Bookings
            </h3>
            <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full text-xs font-semibold bg-neutral-100 text-neutral-700 border border-neutral-200 tabular-nums">
              {categorizedBookings[group].length}
            </span>
          </div>

          {categorizedBookings[group].length === 0 ? (
            <div className="rounded-2xl px-6 py-6 bg-neutral-50/80 border border-dashed border-neutral-200 text-center">
              <p className="text-sm text-muted-foreground">
                No{" "}
                {group === "Active"
                  ? "upcoming or pending"
                  : group === "Canceled"
                  ? "canceled or expired"
                  : "completed"}{" "}
                bookings yet.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {categorizedBookings[group].map((booking) => {
                const nights =
                  booking?.arrivalDate && booking?.departureDate
                    ? Math.max(
                        1,
                        Math.round(
                          (new Date(booking.departureDate) -
                            new Date(booking.arrivalDate)) /
                            86_400_000
                        )
                      )
                    : 1;

                const isInactive = ["Canceled", "No_Show", "Expired"].includes(
                  booking.status
                );
                const isUnpaidPending =
                  ["Pending_Payment", "Pending_Confirmation"].includes(
                    booking.status
                  ) && booking.paymentStatus !== "Paid";
                const isResubmissionRequired =
                  isUnpaidPending &&
                  booking.paymentStatus === "Resubmission_Required";
                const isProofSubmitted =
                  isUnpaidPending &&
                  booking.paymentStatus === "Proof_Submitted";
                const expiryInfo = formatHoldExpiry(
                  booking.paymentExpiresAt,
                  nowMs
                );
                const isPaidConfirmed =
                  booking.paymentStatus === "Paid" || booking.adminConfirmed;
                const paidAmount =
                  Number(booking.finalAmount ?? booking.payment) || 0;
                // Refunds are strictly allowed ONLY after payment is verified with a bank slip
                const isPaidWithBankSlip =
                  isPaidConfirmed &&
                  Boolean(booking.paymentProofImage) &&
                  paidAmount > 0;
                const daysUntilArrival =
                  (new Date(booking.arrivalDate).getTime() - Date.now()) /
                  86_400_000;
                const canSelfCancelPaid =
                  isPaidConfirmed &&
                  ["Confirmed", "Ongoing"].includes(booking.status) &&
                  daysUntilArrival >= freeCancelDays;
                const canRequestRefund =
                  isPaidWithBankSlip &&
                  (booking.refundStatus === "None" || !booking.refundStatus) &&
                  ((["Confirmed", "Ongoing"].includes(booking.status) &&
                    daysUntilArrival >= freeCancelDays) ||
                    booking.status === "Canceled");
                const isNonRefundableWindow =
                  isPaidConfirmed &&
                  ["Confirmed", "Ongoing"].includes(booking.status) &&
                  !canSelfCancelPaid;
                const canDeleteOldBooking =
                  ["Completed", "Canceled", "Expired", "No_Show"].includes(
                    booking.status
                  ) && booking.refundStatus !== "Refund_Pending";

                const statusMeta = getBookingStatusMeta(booking);

                const adminSupportWaUrl =
                  booking.whatsappOrderUrl ||
                  (adminWhatsappDigits.length >= 7
                    ? `https://wa.me/${adminWhatsappDigits}?text=${encodeURIComponent(
                        `Hello StayLux Admin! Inquiry regarding booking ${booking.bookingRef}.`
                      )}`
                    : "");

                const hasFooterActions =
                  isUnpaidPending ||
                  booking.adminConfirmed ||
                  (adminSupportWaUrl && !isInactive) ||
                  canSelfCancelPaid ||
                  canRequestRefund ||
                  (booking.refundStatus === "Refunded" &&
                    Boolean(booking.refundProofImage)) ||
                  isNonRefundableWindow ||
                  canDeleteOldBooking;

                return (
                  <Card
                    key={booking._id}
                    className={`flex flex-col md:flex-row rounded-2xl overflow-hidden border transition-shadow ${
                      isInactive
                        ? "border-neutral-200/80 bg-white/95 shadow-2xs hover:shadow-sm"
                        : "border-neutral-200 bg-white shadow-xs hover:shadow-md"
                    }`}
                  >
                    {/* Proportional Cover Image */}
                    <div className="relative h-44 md:h-auto md:w-56 lg:w-64 shrink-0 bg-neutral-100">
                      <img
                        src={booking?.hotelId?.image || "/assets/hero/hero.jpg"}
                        alt={booking?.hotelId?.name || "Hotel"}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/assets/hero/hero.jpg";
                        }}
                        className={`w-full h-full object-cover ${
                          isInactive ? "opacity-90" : ""
                        }`}
                      />
                      {booking.bookingRef && (
                        <span className="absolute top-3 left-3 bg-neutral-950/85 backdrop-blur-xs text-white text-[11px] font-mono font-semibold px-2.5 py-1 rounded-md shadow-xs">
                          {booking.bookingRef}
                        </span>
                      )}
                    </div>

                    {/* Structured Card Body */}
                    <div className="flex-1 min-w-0 p-4 sm:p-5 flex flex-col justify-between gap-3.5">
                      {/* Row 1: Property Title + Price & Unified Status */}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <h4 className="text-lg sm:text-xl font-bold text-neutral-950 leading-snug truncate">
                            {booking?.hotelId ? (
                              <Link
                                to={`/hotels/${booking.hotelId._id}`}
                                className="hover:text-amber-600 transition-colors"
                              >
                                {booking.hotelId.name}
                              </Link>
                            ) : (
                              "StayLux Property"
                            )}
                          </h4>
                          <p className="text-xs text-neutral-500 flex items-center gap-1.5">
                            <FaMapMarkerAlt className="shrink-0 text-neutral-400" />
                            <span className="truncate">
                              {booking?.hotelId?.location || "Destination"}
                            </span>
                          </p>
                          <p className="text-xs text-neutral-600 flex items-center gap-1.5 capitalize">
                            <FaBed className="shrink-0 text-neutral-400" />
                            <span>
                              {booking.roomsCount || 1} ×{" "}
                              {booking.roomName || `${booking.roomType} Room`} ·{" "}
                              {booking.adults} Adult
                              {booking.adults !== 1 ? "s" : ""}
                              {booking.children > 0
                                ? `, ${booking.children} Child${
                                    booking.children !== 1 ? "ren" : ""
                                  }`
                                : ""}
                            </span>
                          </p>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1.5 shrink-0">
                          <span className="text-lg sm:text-xl font-bold text-neutral-950 tabular-nums leading-none">
                            {formatPrice(booking.finalAmount ?? booking.payment)}
                          </span>
                          <Badge
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${statusMeta.className}`}
                          >
                            {statusMeta.label}
                          </Badge>
                        </div>
                      </div>

                      {/* Row 2: Compact Stay Dates & Verification Strip */}
                      <div className="rounded-xl bg-neutral-50/90 border border-neutral-200/75 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center flex-wrap gap-2 text-neutral-800 font-medium">
                          <Calendar className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                          <span className="tabular-nums">
                            {formatShortDate(booking.arrivalDate)}
                          </span>
                          <ArrowRight className="h-3 w-3 text-neutral-400 shrink-0" />
                          <span className="tabular-nums">
                            {formatShortDate(booking.departureDate)}
                          </span>
                          <span className="text-neutral-400">·</span>
                          <span className="text-neutral-600">
                            {nights} night{nights > 1 ? "s" : ""}
                          </span>
                        </div>

                        {booking.adminConfirmed && !isInactive && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                            Admin Verified · Points Credited
                          </span>
                        )}

                        {isUnpaidPending &&
                          !isResubmissionRequired &&
                          booking.paymentExpiresAt && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800">
                              <Clock className="h-3.5 w-3.5 shrink-0" />
                              {isProofSubmitted
                                ? `Slip submitted (${
                                    booking.paymentReference || "Uploaded"
                                  }) · Awaiting Admin`
                                : `Hold expires ${expiryInfo.formatted}${
                                    expiryInfo.remainingLabel
                                      ? ` (${expiryInfo.remainingLabel})`
                                      : ""
                                  }`}
                            </span>
                          )}
                      </div>

                      {/* Conditional Alerts (Resubmission / Cancellation Reason / Refund) */}
                      {isResubmissionRequired && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900 space-y-1">
                          <p className="font-bold flex items-center gap-1.5">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-600" />
                            Action Required: Resubmit Bank Slip Within {holdHours}{" "}
                            Hours
                          </p>
                          {booking.paymentRejectionReason && (
                            <p className="text-red-800">
                              <strong>Admin Note:</strong>{" "}
                              {booking.paymentRejectionReason}
                            </p>
                          )}
                          {expiryInfo.formatted && (
                            <p className="font-medium text-red-900 flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 shrink-0" />
                              Resubmit before {expiryInfo.formatted}
                              {expiryInfo.remainingLabel
                                ? ` (${expiryInfo.remainingLabel})`
                                : ""}{" "}
                              or booking will be canceled.
                            </p>
                          )}
                        </div>
                      )}

                      {isInactive && booking.cancellationReason && (
                        <p className="text-xs text-red-700/90 bg-red-50/70 border border-red-100 rounded-lg px-3 py-1.5">
                          {booking.cancellationReason}
                        </p>
                      )}

                      {booking.refundStatus === "Refund_Pending" && (
                        <p className="text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded-lg px-3 py-1.5">
                          Full bank refund ({formatPrice(booking.refundAmount)})
                          queued for StayLux Admin transfer (3–5 business days).
                        </p>
                      )}

                      {booking.refundStatus === "Refunded" && (
                        <p className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                          Refund completed ({formatPrice(booking.refundAmount)})
                          {booking.refundReference
                            ? ` · Ref: ${booking.refundReference}`
                            : ""}
                        </p>
                      )}

                      {/* Row 3: Clean Action Bar */}
                      {hasFooterActions && (
                        <div className="pt-3 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2.5">
                          <div className="min-w-0">
                            {isNonRefundableWindow && (
                              <span className="inline-flex items-center gap-1.5 text-[11px] text-neutral-500">
                                <Lock className="h-3 w-3 shrink-0" />
                                Non-refundable within {freeCancelDays} days of
                                check-in
                              </span>
                            )}
                          </div>

                          <div className="flex items-center flex-wrap gap-2 ml-auto">
                            {isUnpaidPending && (
                              <Button
                                size="sm"
                                onClick={() => handleOpenProofModal(booking)}
                                className={`h-8 px-3 text-xs rounded-lg font-semibold gap-1.5 ${
                                  isResubmissionRequired
                                    ? "bg-red-600 hover:bg-red-700 text-white"
                                    : isProofSubmitted
                                    ? "bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300"
                                    : "bg-amber-500 hover:bg-amber-400 text-neutral-950"
                                }`}
                              >
                                {isResubmissionRequired || isProofSubmitted ? (
                                  <RotateCcw className="h-3.5 w-3.5" />
                                ) : (
                                  <Building2 className="h-3.5 w-3.5" />
                                )}
                                {isResubmissionRequired
                                  ? "Resubmit Bank Slip"
                                  : isProofSubmitted
                                  ? "Replace Slip"
                                  : "Upload Bank Slip"}
                              </Button>
                            )}

                            {booking.adminConfirmed &&
                              booking.paymentProofImage && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setViewSlipBooking(booking)}
                                  className="h-8 px-3 text-xs rounded-lg gap-1.5"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  My Slip
                                </Button>
                              )}

                            {booking.adminConfirmed && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handlePrintVoucher(booking)}
                                className="h-8 px-3 text-xs rounded-lg gap-1.5"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                Voucher
                              </Button>
                            )}

                            {adminSupportWaUrl && !isInactive && (
                              <Button
                                size="sm"
                                asChild
                                className="h-8 px-3 text-xs rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                              >
                                <a
                                  href={adminSupportWaUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <FaWhatsapp className="h-3.5 w-3.5" />
                                  StayLux Admin
                                </a>
                              </Button>
                            )}

                            {booking?.hotelId?._id &&
                              booking.adminConfirmed &&
                              !isInactive && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  asChild
                                  className="h-8 px-3 text-xs rounded-lg"
                                >
                                  <Link
                                    to={`/hotels/${booking.hotelId._id}#reviews`}
                                    className="gap-1.5"
                                  >
                                    <Star className="h-3.5 w-3.5" />
                                    Review
                                  </Link>
                                </Button>
                              )}

                            {booking.refundStatus === "Refunded" &&
                              booking.refundProofImage && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    setViewRefundSlipBooking(booking)
                                  }
                                  className="h-8 px-3 text-xs rounded-lg border-emerald-200 text-emerald-800 hover:bg-emerald-50 gap-1.5"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Refund Slip
                                </Button>
                              )}

                            {canRequestRefund && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isRequestingRefund}
                                onClick={() => handleOpenRefundModal(booking)}
                                className="h-8 px-3 text-xs rounded-lg text-blue-700 border-blue-200 bg-blue-50/70 hover:bg-blue-100 hover:text-blue-800 font-semibold gap-1.5"
                              >
                                <Banknote className="h-3.5 w-3.5" />
                                {booking.status === "Canceled"
                                  ? "Request Refund"
                                  : "Cancel & Request Refund"}
                              </Button>
                            )}

                            {(isUnpaidPending ||
                              (canSelfCancelPaid && !canRequestRefund)) && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isCanceling}
                                onClick={() => setCancelTarget(booking)}
                                className="h-8 px-3 text-xs rounded-lg text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                              >
                                Cancel
                              </Button>
                            )}

                            {canDeleteOldBooking && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={isDeletingOld}
                                    className="h-8 px-3 text-xs rounded-lg text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 gap-1.5"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Delete
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      Delete Old Booking {booking.bookingRef}?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently remove{" "}
                                      <strong>
                                        {booking.hotelId?.name ||
                                          "this reservation"}
                                      </strong>{" "}
                                      ({booking.status.replace(/_/g, " ")}) from
                                      your My Bookings history.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Keep</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() =>
                                        handleDeleteOldBooking(booking)
                                      }
                                      className="bg-red-600 hover:bg-red-700 text-white"
                                    >
                                      Delete Booking
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      ))}

      {/* Bank Transfer Details & Proof Upload / Resubmission Modal */}
      <Dialog
        open={Boolean(proofBooking)}
        onOpenChange={(v) => !v && setProofBooking(null)}
      >
        <DialogContent className="max-w-lg rounded-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {proofBooking?.paymentStatus === "Resubmission_Required"
                ? `Resubmit Bank Transfer Slip — ${proofBooking?.bookingRef}`
                : proofBooking?.paymentStatus === "Proof_Submitted"
                ? `Replace Bank Transfer Slip — ${proofBooking?.bookingRef}`
                : `Bank Transfer Instructions — ${proofBooking?.bookingRef}`}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Transfer{" "}
              <strong>
                {formatPrice(
                  proofBooking?.finalAmount ?? proofBooking?.payment ?? 0
                )}
              </strong>{" "}
              to StayLux below, then submit your bank slip via Option 1 below or
              StayLux Admin WhatsApp.
            </DialogDescription>
          </DialogHeader>

          {proofBooking?.paymentStatus === "Resubmission_Required" && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-red-600 shrink-0" />
                Previous Slip Rejected — Resubmit Within {holdHours} Hours
              </p>
              {proofBooking.paymentRejectionReason && (
                <p>
                  <strong>Reason:</strong> {proofBooking.paymentRejectionReason}
                </p>
              )}
              {proofBooking.paymentExpiresAt && (() => {
                const modalExpiry = formatHoldExpiry(
                  proofBooking.paymentExpiresAt,
                  nowMs
                );
                return modalExpiry.formatted ? (
                  <p className="font-semibold">
                    Deadline: {modalExpiry.formatted}
                    {modalExpiry.remainingLabel
                      ? ` (${modalExpiry.remainingLabel})`
                      : ""}{" "}
                    — booking will be canceled automatically if missed.
                  </p>
                ) : null;
              })()}
            </div>
          )}

          {proofBooking?.paymentExpiresAt &&
            proofBooking?.paymentStatus !== "Resubmission_Required" && (() => {
              const modalExpiry = formatHoldExpiry(
                proofBooking.paymentExpiresAt,
                nowMs
              );
              return modalExpiry.formatted ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Hold expires: <strong>{modalExpiry.formatted}</strong>
                    {modalExpiry.remainingLabel
                      ? ` (${modalExpiry.remainingLabel})`
                      : ""}
                  </span>
                </div>
              ) : null;
            })()}

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs space-y-1">
            {bankDetails.bankName && (
              <p>
                <strong>Bank:</strong> {bankDetails.bankName}{" "}
                {bankDetails.branchName ? `(${bankDetails.branchName})` : ""}
              </p>
            )}
            {bankDetails.accountName && (
              <p>
                <strong>Account Holder:</strong> {bankDetails.accountName}
              </p>
            )}
            {bankDetails.accountNumber && (
              <p>
                <strong>Account Number:</strong>{" "}
                <span className="font-mono font-bold">
                  {bankDetails.accountNumber}
                </span>
              </p>
            )}
            {bankDetails.swiftCode && (
              <p>
                <strong>SWIFT:</strong>{" "}
                <span className="font-mono">{bankDetails.swiftCode}</span>
              </p>
            )}
            <p>
              <strong>Mandatory Reference:</strong>{" "}
              <span className="font-mono font-bold text-amber-900">
                {proofBooking?.bookingRef}
              </span>
            </p>
          </div>

          <form onSubmit={handleSubmitProof} className="space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-600">
              Option 1: Submit Bank Slip / Transfer Reference Here
            </p>
            <div>
              <label className="text-xs font-semibold block mb-1">
                Bank Transfer Reference / Receipt #
              </label>
              <Input
                value={proofRef}
                onChange={(e) => setProofRef(e.target.value)}
                placeholder="e.g. TXN-9845123"
              />
            </div>
            <label className="flex items-center justify-center gap-2 h-10 px-3 rounded-lg border border-dashed border-amber-400 bg-amber-50/40 text-xs font-medium text-neutral-800 hover:bg-amber-50 cursor-pointer">
              <Upload className="h-4 w-4 text-amber-600" />
              <span>
                {proofSlip
                  ? "New Bank Slip Image Ready ✓ (Click to Change)"
                  : proofBooking?.paymentStatus === "Resubmission_Required" ||
                    proofBooking?.paymentStatus === "Proof_Submitted"
                  ? "Upload Corrected Bank Slip Image * (Required)"
                  : "Upload Bank Transfer Slip Image * (Required)"}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleSlipFile}
                className="hidden"
              />
            </label>
            {proofSlip && (
              <div className="flex items-center gap-3 p-2 rounded-lg border bg-neutral-50">
                <img
                  src={proofSlip}
                  alt="Bank slip preview"
                  className="h-14 w-20 object-cover rounded border"
                />
                <p className="text-xs text-neutral-600 flex-1">
                  New slip attached and ready to submit.
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setProofSlip("")}
                  className="h-7 text-xs text-red-600 hover:text-red-700"
                >
                  Remove
                </Button>
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="submit"
                disabled={isUploadingProof}
                className="flex-1 bg-neutral-950 hover:bg-neutral-800 text-white"
              >
                {isUploadingProof
                  ? "Submitting..."
                  : proofBooking?.paymentStatus === "Resubmission_Required" ||
                    proofBooking?.paymentStatus === "Proof_Submitted"
                  ? "Resubmit Bank Slip to Admin"
                  : "Submit Proof to Admin"}
              </Button>
              {(proofBooking?.whatsappOrderUrl ||
                adminWhatsappDigits.length >= 7) && (
                <Button
                  asChild
                  type="button"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                >
                  <a
                    href={
                      proofBooking?.whatsappOrderUrl ||
                      `https://wa.me/${adminWhatsappDigits}?text=${encodeURIComponent(
                        `Hello StayLux Admin! Here is my bank transfer slip for booking ${
                          proofBooking?.bookingRef || ""
                        }.`
                      )}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FaWhatsapp className="h-4 w-4" />
                    Send via WhatsApp
                  </a>
                </Button>
              )}
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Guest Submitted Bank Slip Preview Modal */}
      <Dialog
        open={Boolean(viewSlipBooking)}
        onOpenChange={(v) => !v && setViewSlipBooking(null)}
      >
        <DialogContent className="max-w-xl rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              Verified Bank Transfer Slip — {viewSlipBooking?.bookingRef}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {viewSlipBooking?.paymentReference
                ? `Reference: ${viewSlipBooking.paymentReference}`
                : "Verified by StayLux Admin"}
            </DialogDescription>
          </DialogHeader>
          {viewSlipBooking?.paymentProofImage && (
            <img
              src={viewSlipBooking.paymentProofImage}
              alt="Verified bank transfer slip"
              className="w-full max-h-[65vh] object-contain rounded-xl border"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Refund Transfer Proof Slip Preview Modal */}
      <Dialog
        open={Boolean(viewRefundSlipBooking)}
        onOpenChange={(v) => !v && setViewRefundSlipBooking(null)}
      >
        <DialogContent className="max-w-xl rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              Bank Refund Transfer Slip — {viewRefundSlipBooking?.bookingRef}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Refunded{" "}
              {formatPrice(Number(viewRefundSlipBooking?.refundAmount) || 0)}
              {viewRefundSlipBooking?.refundReference
                ? ` · Ref: ${viewRefundSlipBooking.refundReference}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          {viewRefundSlipBooking?.refundProofImage && (
            <img
              src={viewRefundSlipBooking.refundProofImage}
              alt="Bank refund transfer slip"
              className="w-full max-h-[65vh] object-contain rounded-xl border"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Dedicated Bank Refund Request Modal (ONLY for Paid-With-Bank-Slip Bookings) */}
      <Dialog
        open={Boolean(refundTarget)}
        onOpenChange={(v) => !v && setRefundTarget(null)}
      >
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              {refundTarget?.status === "Canceled"
                ? `Request Bank Refund (${refundTarget?.bookingRef})`
                : `Cancel & Request Full Bank Refund (${refundTarget?.bookingRef})`}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {refundTarget?.status === "Canceled"
                ? `Your payment of ${formatPrice(
                    refundTarget?.finalAmount ?? refundTarget?.payment ?? 0
                  )} was verified via bank slip. Enter your bank account below so StayLux Admin can transfer your refund (3–5 business days).`
                : `Your verified bank transfer payment of ${formatPrice(
                    refundTarget?.finalAmount ?? refundTarget?.payment ?? 0
                  )} qualifies for a 100% refund (at least ${freeCancelDays} days before arrival). Your rooms will be released immediately and StayLux Admin will transfer your refund within 3–5 business days.`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitRefundRequest} className="space-y-3">
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 space-y-2.5">
              <p className="text-xs font-bold text-blue-950">
                Your Bank Account for Refund Transfer *
              </p>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <Input
                  required
                  placeholder="Bank Name *"
                  value={refundBank.bankName}
                  onChange={(e) =>
                    setRefundBank((p) => ({ ...p, bankName: e.target.value }))
                  }
                />
                <Input
                  placeholder="Branch Name"
                  value={refundBank.branchName}
                  onChange={(e) =>
                    setRefundBank((p) => ({
                      ...p,
                      branchName: e.target.value,
                    }))
                  }
                />
                <Input
                  required
                  placeholder="Account Holder Name *"
                  value={refundBank.accountName}
                  onChange={(e) =>
                    setRefundBank((p) => ({
                      ...p,
                      accountName: e.target.value,
                    }))
                  }
                />
                <Input
                  required
                  placeholder="Account Number *"
                  value={refundBank.accountNumber}
                  onChange={(e) =>
                    setRefundBank((p) => ({
                      ...p,
                      accountNumber: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">
                Reason for Refund (Optional)
              </label>
              <Input
                value={refundReasonInput}
                onChange={(e) => setRefundReasonInput(e.target.value)}
                placeholder="Change of travel plans, etc."
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRefundTarget(null)}
              >
                Close
              </Button>
              <Button
                type="submit"
                disabled={isRequestingRefund}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isRequestingRefund
                  ? "Submitting..."
                  : refundTarget?.status === "Canceled"
                  ? "Submit Refund Request"
                  : "Confirm Cancel & Request Refund"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Cancel Modal (Unpaid Holds & Non-Slip Bookings) */}
      <Dialog
        open={Boolean(cancelTarget)}
        onOpenChange={(v) => !v && setCancelTarget(null)}
      >
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              Cancel Booking ({cancelTarget?.bookingRef})
            </DialogTitle>
            <DialogDescription className="text-xs">
              Your held rooms will be released immediately with no charges.
              (Refunds apply only to bookings paid with a verified bank transfer
              slip.)
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmCancel} className="space-y-3">
            <div>
              <label className="text-xs font-semibold block mb-1">
                Cancellation Reason (Optional)
              </label>
              <Input
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Change of travel dates, etc."
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCancelTarget(null)}
              >
                Keep Booking
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={isCanceling}
              >
                {isCanceling ? "Canceling..." : "Yes, Cancel Booking"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MyBookings;
