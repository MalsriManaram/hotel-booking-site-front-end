import { useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  Eye,
  MessageCircle,
  RefreshCw,
} from "lucide-react";
import {
  useUpdateBookingStatusAdminMutation,
  useMarkBookingRefundedAdminMutation,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { BookingListSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function AdminBookingsManager({ bookings = [], isLoading }) {
  const { formatPrice } = useCurrency();
  const [bookingFilter, setBookingFilter] = useState("ALL");
  const [slipModalBooking, setSlipModalBooking] = useState(null);
  const [updateBookingStatus] = useUpdateBookingStatusAdminMutation();
  const [markRefunded] = useMarkBookingRefundedAdminMutation();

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
      `Enter bank refund transfer reference for ${booking.bookingRef} (${formatPrice(
        booking.refundAmount || booking.finalAmount || booking.payment
      )}):`,
      `REF-${booking.bookingRef}`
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

  const proofSubmittedCount = bookings.filter(
    (b) =>
      b.paymentStatus === "Proof_Submitted" &&
      !["Canceled", "Expired", "No_Show"].includes(b.status)
  ).length;

  const pendingRefundsCount = bookings.filter(
    (b) => b.refundStatus === "Refund_Pending"
  ).length;

  const filteredBookings = bookings.filter((b) => {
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

      {isLoading ? (
        <BookingListSkeleton count={4} />
      ) : filteredBookings.length === 0 ? (
        <Card className="p-8 text-center rounded-2xl border-dashed">
          <p className="text-muted-foreground">No bookings in this filter.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredBookings.map((b) => {
            const guestPhone = (b.phone || "").replace(/[^0-9]/g, "");
            const replyGuestWa = guestPhone
              ? `https://wa.me/${guestPhone}?text=${encodeURIComponent(
                  b.adminConfirmed
                    ? `✅ Hello ${b.firstName}! Your StayLux bank transfer has been verified and booking ${
                        b.bookingRef || b._id
                      } at ${
                        b.hotelId?.name || "your hotel"
                      } (${new Date(b.arrivalDate).toLocaleDateString()} - ${new Date(
                        b.departureDate
                      ).toLocaleDateString()}) is CONFIRMED. Your official voucher is ready in My Bookings!`
                    : `Hello ${b.firstName}! Regarding your StayLux bank transfer reservation (${
                        b.bookingRef || b._id
                      }) at ${b.hotelId?.name || "our property"} — please share your transfer slip so we can confirm your booking.`
                )}`
              : null;

            const finalAmt = Number(b.finalAmount ?? b.payment) || 0;
            const commAmt = Number(b.commissionAmount) || 0;
            const netAmt = Number(b.hotelNetAmount ?? finalAmt - commAmt) || 0;

            return (
              <Card key={b._id} className="rounded-2xl shadow-sm">
                <CardContent className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded font-semibold">
                        {b.bookingRef || b._id.slice(-6)}
                      </span>
                      <span className="font-bold text-base">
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
                          Refunded ({b.refundReference})
                        </Badge>
                      )}
                    </div>

                    <p className="text-sm text-gray-700">
                      Guest:{" "}
                      <strong>
                        {b.firstName} {b.lastName}
                      </strong>{" "}
                      • {b.email} • {b.phone}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(b.arrivalDate).toLocaleDateString()} →{" "}
                      {new Date(b.departureDate).toLocaleDateString()} •{" "}
                      {b.adults} Adults, {b.children} Children
                    </p>
                    <p className="text-xs">
                      Gross:{" "}
                      <strong className="text-neutral-950">
                        {formatPrice(finalAmt)}
                      </strong>{" "}
                      • Website Cut ({b.commissionRate ?? 10}%):{" "}
                      <strong className="text-purple-700">
                        {formatPrice(commAmt)}
                      </strong>{" "}
                      • Hotel Net Payout:{" "}
                      <strong className="text-emerald-700">
                        {formatPrice(netAmt)}
                      </strong>{" "}
                      <span className="text-muted-foreground">
                        ({(b.payoutStatus || "Pending_Payment").replace(/_/g, " ")})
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
                            className="h-6 text-[11px] gap-1"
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
                          <p>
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

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                          Verify &amp; Confirm Booking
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
                            ? "WhatsApp Confirmation"
                            : "WhatsApp Guest"}
                        </a>
                      </Button>
                    )}

                    <Select
                      value={b.paymentStatus || "Awaiting_Bank_Transfer"}
                      onValueChange={(val) =>
                        handleBookingChange(b._id, { paymentStatus: val })
                      }
                    >
                      <SelectTrigger className="w-44 h-9 text-xs">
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
                      value={b.status}
                      onValueChange={(val) =>
                        handleBookingChange(b._id, { status: val })
                      }
                    >
                      <SelectTrigger className="w-36 h-9 text-xs">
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
