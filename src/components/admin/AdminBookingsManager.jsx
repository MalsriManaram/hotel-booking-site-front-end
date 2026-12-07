import { useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  MessageCircle,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import {
  useUpdateBookingStatusAdminMutation,
  useMarkBookingRefundedAdminMutation,
  useDeleteBookingAdminMutation,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { BookingListSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
  if (val === "Pending_Confirmation") return "Pending_Payment";
  return "Pending_Payment";
}

function formatSafeDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString();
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
  const [updateBookingStatus] = useUpdateBookingStatusAdminMutation();
  const [markRefunded] = useMarkBookingRefundedAdminMutation();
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

  const handleMarkRefunded = async (booking) => {
    const ref = window.prompt(
      `Enter bank refund transfer reference for ${
        booking.bookingRef || booking._id
      } (${formatPrice(
        booking.refundAmount || booking.finalAmount || booking.payment
      )}):`,
      `REF-${booking.bookingRef || booking._id.slice(-6)}`
    );
    if (ref === null) return;
    try {
      const res = await markRefunded({
        id: booking._id,
        refundReference: ref,
      }).unwrap();
      toast.success(res.message || "Refund marked complete");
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

  return (
    <div className="space-y-4">
      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-red-900">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            Could not load reservations from the server.
          </span>
          {onRetry && (
            <Button size="sm" variant="outline" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { key: "ALL", label: `All (${bookings.length})` },
            {
              key: "Proof_Submitted",
              label: `Proof Submitted (${proofSubmittedCount})`,
            },
            { key: "Pending_Payment", label: "Awaiting Transfer" },
            { key: "Confirmed", label: "Confirmed" },
            {
              key: "Refund_Pending",
              label: `Pending Refunds (${pendingRefundsCount})`,
            },
            { key: "Completed", label: "Completed" },
            { key: "Canceled", label: "Canceled / Expired" },
          ].map((f) => (
            <Button
              key={f.key}
              size="sm"
              variant={bookingFilter === f.key ? "default" : "outline"}
              onClick={() => setBookingFilter(f.key)}
            >
              {f.label}
            </Button>
          ))}
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search ref, guest, or hotel..."
            className="pl-9 h-9 text-sm bg-white"
          />
        </div>
      </div>

      {isLoading ? (
        <BookingListSkeleton count={4} />
      ) : filteredBookings.length === 0 ? (
        <Card className="p-8 text-center rounded-2xl border-dashed">
          <p className="text-muted-foreground">
            {searchTerm.trim()
              ? `No reservations matched "${searchTerm.trim()}".`
              : "No reservations in this filter."}
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredBookings.map((b) => {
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
            const contactDetails = [b.email, b.phone].filter(Boolean).join(" • ");

            return (
              <Card key={b._id} className="rounded-2xl shadow-sm bg-white">
                <CardContent className="p-5 flex flex-col xl:flex-row xl:items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded font-semibold">
                        {b.bookingRef || b._id.slice(-6)}
                      </span>
                      <span className="font-bold text-base break-words">
                        {b.hotelId?.name || "Deleted Property"}
                      </span>
                      <Badge variant="outline" className="capitalize">
                        {b.roomsCount || 1} × {b.roomName || b.roomType}
                      </Badge>
                      {!["Canceled", "No_Show", "Expired"].includes(b.status) && (
                        <Badge
                          variant="outline"
                          className={
                            b.adminConfirmed
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200 text-[10px]"
                              : b.paymentStatus === "Proof_Submitted"
                              ? "bg-blue-50 text-blue-800 border-blue-200 text-[10px]"
                              : "bg-amber-50 text-amber-800 border-amber-200 text-[10px]"
                          }
                        >
                          {b.adminConfirmed
                            ? "Admin Confirmed · Email Sent & Points Credited"
                            : b.paymentStatus === "Proof_Submitted"
                            ? "Bank Proof Submitted — Verify Transfer"
                            : "Awaiting Bank Transfer"}
                        </Badge>
                      )}
                      {b.refundStatus === "Refund_Pending" && (
                        <Badge className="bg-red-600 text-white text-[10px]">
                          Refund Pending ({formatPrice(b.refundAmount || finalAmt)})
                        </Badge>
                      )}
                      {b.refundStatus === "Refunded" && (
                        <Badge className="bg-emerald-600 text-white text-[10px]">
                          Refunded ({b.refundReference || "Completed"})
                        </Badge>
                      )}
                    </div>

                    <p className="text-sm text-gray-700 break-words">
                      Guest:{" "}
                      <strong>
                        {b.firstName} {b.lastName}
                      </strong>
                      {contactDetails ? ` • ${contactDetails}` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatSafeDate(b.arrivalDate)} →{" "}
                      {formatSafeDate(b.departureDate)} • {b.adults || 1} Adults,{" "}
                      {b.children || 0} Children
                    </p>
                    <p className="text-xs flex flex-wrap gap-x-2 gap-y-0.5">
                      <span>
                        Gross:{" "}
                        <strong className="text-neutral-950">
                          {formatPrice(finalAmt)}
                        </strong>
                      </span>
                      <span>•</span>
                      <span>
                        Website Cut ({b.commissionRate ?? 10}%):{" "}
                        <strong className="text-purple-700">
                          {formatPrice(commAmt)}
                        </strong>
                      </span>
                      <span>•</span>
                      <span>
                        Hotel Net Payout:{" "}
                        <strong className="text-emerald-700">
                          {formatPrice(netAmt)}
                        </strong>{" "}
                        <span className="text-muted-foreground">
                          ({(b.payoutStatus || "Pending_Payment").replace(/_/g, " ")})
                        </span>
                      </span>
                    </p>

                    {(b.paymentReference || b.paymentProofImage) && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                        {b.paymentReference && (
                          <span className="bg-blue-50 border border-blue-200 text-blue-900 px-2.5 py-0.5 rounded font-mono">
                            Transfer Ref: {b.paymentReference}
                          </span>
                        )}
                        {b.paymentProofImage && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setSlipModalBooking(b)}
                            className="h-7 text-[11px] gap-1"
                          >
                            <Eye className="h-3 w-3" />
                            View Bank Slip
                          </Button>
                        )}
                      </div>
                    )}

                    {b.refundStatus === "Refund_Pending" &&
                      b.refundBankDetails?.accountNumber && (
                        <div className="mt-1.5 rounded-xl bg-red-50 border border-red-200 p-2.5 text-xs text-red-950 space-y-0.5">
                          <p className="font-bold">
                            Guest Refund Bank Account (Transfer{" "}
                            {formatPrice(b.refundAmount || finalAmt)}):
                          </p>
                          <p className="break-words">
                            {b.refundBankDetails.bankName}
                            {b.refundBankDetails.branchName
                              ? ` (${b.refundBankDetails.branchName})`
                              : ""}{" "}
                            • {b.refundBankDetails.accountName} •{" "}
                            <span className="font-mono font-bold">
                              {b.refundBankDetails.accountNumber}
                            </span>
                          </p>
                        </div>
                      )}
                  </div>

                  <div className="flex flex-wrap items-center xl:justify-end gap-2 shrink-0 xl:max-w-[420px]">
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
                          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verify &amp; Confirm
                        </Button>
                      )}

                    {b.refundStatus === "Refund_Pending" && (
                      <Button
                        size="sm"
                        onClick={() => handleMarkRefunded(b)}
                        className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Mark Refund Sent
                      </Button>
                    )}

                    {replyGuestWa && (
                      <Button
                        size="sm"
                        asChild
                        className="bg-green-600 hover:bg-green-700 text-white gap-1.5"
                      >
                        <a
                          href={replyGuestWa}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          {b.adminConfirmed
                            ? "WhatsApp Confirm"
                            : "WhatsApp Guest"}
                        </a>
                      </Button>
                    )}

                    <Select
                      value={normalizeSelectPaymentStatus(b.paymentStatus)}
                      onValueChange={(val) =>
                        handleBookingChange(b._id, { paymentStatus: val })
                      }
                    >
                      <SelectTrigger className="w-44 h-9 text-xs bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Awaiting_Bank_Transfer">
                          Awaiting Bank Transfer
                        </SelectItem>
                        <SelectItem value="Proof_Submitted">
                          Proof Submitted
                        </SelectItem>
                        <SelectItem value="Paid">Paid / Verified</SelectItem>
                        <SelectItem value="Refunded">Refunded</SelectItem>
                        <SelectItem value="Expired">Expired</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select
                      value={normalizeSelectBookingStatus(b.status)}
                      onValueChange={(val) =>
                        handleBookingChange(b._id, { status: val })
                      }
                    >
                      <SelectTrigger className="w-36 h-9 text-xs bg-white">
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

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={isDeleting}
                          className="h-9 gap-1.5"
                          title="Delete reservation permanently"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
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
                            <strong>
                              {b.hotelId?.name || "this property"}
                            </strong>
                            . Any held room dates will be immediately freed and
                            this record cannot be recovered.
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
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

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
    </div>
  );
}
