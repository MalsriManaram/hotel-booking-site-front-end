import { useState } from "react";
import { Link } from "react-router";
import {
  useGetBookingsbyUserIdQuery,
  useCancelBookingMutation,
  useSubmitPaymentProofMutation,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { compressImageFile } from "@/lib/imageUtils";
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
import { useUser } from "@clerk/clerk-react";
import { FaMapMarkerAlt, FaBed, FaWhatsapp } from "react-icons/fa";
import { MdDateRange } from "react-icons/md";
import {
  Building2,
  Clock,
  Mail,
  Printer,
  ShieldCheck,
  Star,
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

const MyBookings = () => {
  const { user } = useUser();
  const userId = user?.id;
  const { formatPrice } = useCurrency();

  const { data, isLoading } = useGetBookingsbyUserIdQuery(userId, {
    skip: !userId,
  });
  const [cancelBooking, { isLoading: isCanceling }] = useCancelBookingMutation();
  const [submitProof, { isLoading: isUploadingProof }] =
    useSubmitPaymentProofMutation();

  const bookings = data?.bookings || [];
  const bankDetails = data?.bankDetails || {};
  const freeCancelDays = Number(data?.freeCancellationDays ?? 7);
  const adminWhatsappDigits = data?.adminWhatsappDigits || "";
  const adminSupportEmail = data?.adminSupportEmail || "support@staylux.com";

  // Bank transfer proof modal state
  const [proofBooking, setProofBooking] = useState(null);
  const [proofRef, setProofRef] = useState("");
  const [proofSlip, setProofSlip] = useState("");

  // Cancellation + Refund bank details modal state
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [refundBank, setRefundBank] = useState({
    bankName: "",
    branchName: "",
    accountName: "",
    accountNumber: "",
  });

  const handleOpenProofModal = (booking) => {
    setProofBooking(booking);
    setProofRef(booking.paymentReference || "");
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
    try {
      await submitProof({
        id: proofBooking._id,
        paymentReference: proofRef.trim(),
        paymentProofImage: proofSlip,
      }).unwrap();
      toast.success(
        "Bank transfer proof submitted! StayLux Admin will confirm shortly."
      );
      setProofBooking(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to submit payment proof");
    }
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancelTarget) return;
    const isPaid =
      cancelTarget.paymentStatus === "Paid" || cancelTarget.adminConfirmed;
    if (
      isPaid &&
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
        refundBankDetails: isPaid ? refundBank : undefined,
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
        <div key={group}>
          <h3 className="text-xl font-bold mb-3">
            {group === "Active"
              ? "Upcoming & Pending Payment"
              : group === "Canceled"
              ? "Canceled & Expired"
              : "Completed"}{" "}
            Bookings ({categorizedBookings[group].length})
          </h3>
          {categorizedBookings[group].length === 0 ? (
            <Card className="rounded-2xl px-6 py-8 bg-gray-50/70 border-dashed text-center">
              <p className="text-muted-foreground">
                No {group.toLowerCase()} bookings yet.
              </p>
            </Card>
          ) : (
            <div className="space-y-5">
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

                const isUnpaidPending =
                  ["Pending_Payment", "Pending_Confirmation"].includes(
                    booking.status
                  ) && booking.paymentStatus !== "Paid";
                const isPaidConfirmed =
                  booking.paymentStatus === "Paid" || booking.adminConfirmed;
                const daysUntilArrival =
                  (new Date(booking.arrivalDate).getTime() - Date.now()) /
                  86_400_000;
                const canSelfCancelPaid =
                  isPaidConfirmed &&
                  ["Confirmed", "Ongoing"].includes(booking.status) &&
                  daysUntilArrival >= freeCancelDays;

                const adminSupportWaUrl =
                  booking.whatsappOrderUrl ||
                  (adminWhatsappDigits.length >= 7
                    ? `https://wa.me/${adminWhatsappDigits}?text=${encodeURIComponent(
                        `Hello StayLux Admin! Inquiry regarding booking ${booking.bookingRef}.`
                      )}`
                    : "");

                return (
                  <Card
                    key={booking._id}
                    className="grid grid-cols-1 md:grid-cols-5 shadow-md rounded-2xl overflow-hidden bg-white hover:shadow-xl transition-shadow"
                  >
                    <div className="md:col-span-2 relative min-h-[200px]">
                      <img
                        src={booking?.hotelId?.image || "/assets/hero/hero.jpg"}
                        alt={booking?.hotelId?.name || "Hotel"}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/assets/hero/hero.jpg";
                        }}
                        className="w-full h-full object-cover"
                      />
                      {booking.bookingRef && (
                        <span className="absolute top-3 left-3 bg-black/80 text-white text-xs font-mono px-2.5 py-1 rounded-md">
                          {booking.bookingRef}
                        </span>
                      )}
                    </div>

                    <div className="md:col-span-3 p-6 flex flex-col justify-between space-y-4">
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <h4 className="text-2xl font-bold">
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
                          <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                            <FaMapMarkerAlt />
                            {booking?.hotelId?.location || "Destination"}
                          </p>
                          <p className="text-sm text-gray-600 flex items-center gap-1.5 capitalize">
                            <FaBed /> {booking.roomsCount || 1} ×{" "}
                            {booking.roomName || `${booking.roomType} Room`} •{" "}
                            {booking.adults} Adults, {booking.children} Children
                            ({nights} night{nights > 1 ? "s" : ""})
                          </p>
                          {isUnpaidPending && booking.paymentExpiresAt && (
                            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 inline-flex items-center gap-1 mt-1">
                              <Clock className="h-3.5 w-3.5 shrink-0" />
                              {booking.paymentStatus === "Proof_Submitted"
                                ? `Proof submitted (${booking.paymentReference || "Slip"}) — awaiting Admin verification`
                                : `Bank transfer hold expires: ${new Date(
                                    booking.paymentExpiresAt
                                  ).toLocaleString()}`}
                            </p>
                          )}
                          {booking.refundStatus === "Refund_Pending" && (
                            <p className="text-xs text-blue-800 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1 inline-block mt-1">
                              Full bank refund ({formatPrice(booking.refundAmount)}) queued for Admin transfer (3–5 business days).
                            </p>
                          )}
                          {booking.refundStatus === "Refunded" && (
                            <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 inline-block mt-1">
                              Refund completed ({formatPrice(booking.refundAmount)}) • Ref: {booking.refundReference}
                            </p>
                          )}
                        </div>

                        <div className="text-sm bg-gray-50 border rounded-xl px-3.5 py-2.5 space-y-1 shrink-0">
                          <p className="flex items-center gap-1.5 font-medium">
                            <MdDateRange /> Check-In:{" "}
                            {new Date(booking.arrivalDate).toLocaleDateString()}
                          </p>
                          <p className="flex items-center gap-1.5 font-medium">
                            <MdDateRange /> Check-Out:{" "}
                            {new Date(booking.departureDate).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xl font-bold">
                            {formatPrice(booking.finalAmount ?? booking.payment)}
                          </span>
                          <Badge
                            className={
                              ["Ongoing", "Confirmed", "Checked_In"].includes(
                                booking.status
                              )
                                ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100"
                                : [
                                    "Pending_Payment",
                                    "Pending_Confirmation",
                                  ].includes(booking.status)
                                ? "bg-amber-100 text-amber-800 hover:bg-amber-100"
                                : ["Canceled", "No_Show", "Expired"].includes(
                                    booking.status
                                  )
                                ? "bg-red-100 text-red-800 hover:bg-red-100"
                                : "bg-gray-100 text-gray-800 hover:bg-gray-100"
                            }
                          >
                            {booking.status.replace(/_/g, " ")}
                          </Badge>
                          {booking.paymentStatus && (
                            <Badge variant="outline" className="text-xs">
                              {booking.paymentStatus.replace(/_/g, " ")}
                            </Badge>
                          )}
                          {!["Canceled", "No_Show", "Expired"].includes(
                            booking.status
                          ) && (
                            <Badge
                              variant="outline"
                              className={
                                booking.adminConfirmed
                                  ? "text-xs border-emerald-300 bg-emerald-50 text-emerald-800 gap-1"
                                  : "text-xs border-amber-300 bg-amber-50 text-amber-800 gap-1"
                              }
                            >
                              {booking.adminConfirmed ? (
                                <>
                                  <ShieldCheck className="h-3 w-3" />
                                  Admin Confirmed · Points Credited
                                </>
                              ) : (
                                <>
                                  <Clock className="h-3 w-3" />
                                  Awaiting Admin Confirmation
                                </>
                              )}
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center flex-wrap gap-2">
                          {isUnpaidPending && (
                            <Button
                              size="sm"
                              onClick={() => handleOpenProofModal(booking)}
                              className="bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold gap-1.5"
                            >
                              <Building2 className="h-3.5 w-3.5" />
                              Bank Details &amp; Proof
                            </Button>
                          )}

                          {booking.adminConfirmed && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handlePrintVoucher(booking)}
                              className="gap-1.5"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              Voucher
                            </Button>
                          )}

                          {adminSupportWaUrl &&
                            !["Canceled", "Expired"].includes(booking.status) && (
                              <Button
                                size="sm"
                                asChild
                                className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                              >
                                <a
                                  href={adminSupportWaUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <FaWhatsapp className="h-4 w-4" />
                                  StayLux Admin
                                </a>
                              </Button>
                            )}

                          {booking?.hotelId?._id &&
                            booking.adminConfirmed &&
                            !["Canceled", "No_Show", "Expired"].includes(
                              booking.status
                            ) && (
                              <Button size="sm" variant="secondary" asChild>
                                <Link
                                  to={`/hotels/${booking.hotelId._id}#reviews`}
                                  className="gap-1"
                                >
                                  <Star className="h-3.5 w-3.5" />
                                  Review
                                </Link>
                              </Button>
                            )}

                          {(isUnpaidPending || canSelfCancelPaid) && (
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={isCanceling}
                              onClick={() => setCancelTarget(booking)}
                            >
                              {isPaidConfirmed ? "Cancel & Refund" : "Cancel"}
                            </Button>
                          )}

                          {isPaidConfirmed &&
                            ["Confirmed", "Ongoing"].includes(booking.status) &&
                            !canSelfCancelPaid && (
                              <span className="text-[11px] text-neutral-500">
                                Non-refundable (&lt;{freeCancelDays}d to arrival)
                              </span>
                            )}
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ))}

      {/* Bank Transfer Details & Proof Upload Modal */}
      <Dialog
        open={Boolean(proofBooking)}
        onOpenChange={(v) => !v && setProofBooking(null)}
      >
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              Bank Transfer Instructions — {proofBooking?.bookingRef}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Transfer{" "}
              <strong>
                {formatPrice(
                  proofBooking?.finalAmount ?? proofBooking?.payment ?? 0
                )}
              </strong>{" "}
              to StayLux below, then submit your transfer proof for Admin
              verification.
            </DialogDescription>
          </DialogHeader>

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
            <label className="flex items-center justify-center gap-2 h-10 px-3 rounded-lg border border-dashed border-neutral-300 text-xs font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer">
              <Upload className="h-4 w-4 text-amber-600" />
              <span>
                {proofSlip
                  ? "Bank Slip Image Ready ✓"
                  : "Upload Bank Transfer Slip Image (Optional)"}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleSlipFile}
                className="hidden"
              />
            </label>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="submit"
                disabled={isUploadingProof}
                className="flex-1 bg-neutral-950 hover:bg-neutral-800 text-white"
              >
                {isUploadingProof ? "Submitting..." : "Submit Proof to Admin"}
              </Button>
              <Button asChild type="button" variant="outline" className="gap-1.5">
                <a
                  href={`mailto:${adminSupportEmail}?subject=${encodeURIComponent(
                    `Payment Proof — ${proofBooking?.bookingRef || ""}`
                  )}`}
                >
                  <Mail className="h-4 w-4" />
                  Email Admin
                </a>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Cancel & 7-Day Bank Refund Modal */}
      <Dialog
        open={Boolean(cancelTarget)}
        onOpenChange={(v) => !v && setCancelTarget(null)}
      >
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              {cancelTarget?.paymentStatus === "Paid" ||
              cancelTarget?.adminConfirmed
                ? `Cancel & Request Full Refund (${cancelTarget?.bookingRef})`
                : `Cancel Unpaid Hold (${cancelTarget?.bookingRef})`}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {cancelTarget?.paymentStatus === "Paid" ||
              cancelTarget?.adminConfirmed
                ? `Your booking qualifies for a 100% bank refund (canceled at least ${freeCancelDays} days before arrival). The hotel will be notified automatically and your rooms released.`
                : "Your held rooms will be released immediately with no charges."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmCancel} className="space-y-3">
            {(cancelTarget?.paymentStatus === "Paid" ||
              cancelTarget?.adminConfirmed) && (
              <div className="rounded-xl border bg-neutral-50 p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-neutral-800">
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
            )}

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
                {isCanceling
                  ? "Canceling..."
                  : cancelTarget?.paymentStatus === "Paid" ||
                    cancelTarget?.adminConfirmed
                  ? "Confirm Cancel & Request Refund"
                  : "Yes, Cancel Booking"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MyBookings;
