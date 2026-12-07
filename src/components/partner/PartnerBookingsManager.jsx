import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, MessageCircle, XCircle } from "lucide-react";
import {
  useGetPartnerBookingsQuery,
  useUpdateBookingStatusPartnerMutation,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { BookingListSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STATUS_BADGE = {
  Pending_Confirmation: "bg-amber-100 text-amber-800 border-amber-200",
  Confirmed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Checked_In: "bg-blue-100 text-blue-800 border-blue-200",
  Ongoing: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Completed: "bg-neutral-200 text-neutral-800 border-neutral-300",
  Canceled: "bg-red-100 text-red-800 border-red-200",
  No_Show: "bg-red-100 text-red-800 border-red-200",
};

export default function PartnerBookingsManager() {
  const { formatPrice } = useCurrency();
  const [filter, setFilter] = useState("ALL");

  const { data, isLoading } = useGetPartnerBookingsQuery();
  const [updateBookingStatus] = useUpdateBookingStatusPartnerMutation();

  const bookings = data?.bookings || [];

  const filtered = bookings.filter((b) => {
    if (filter === "ALL") return true;
    if (filter === "Pending_Confirmation") {
      return (
        b.status === "Pending_Confirmation" ||
        (b.paymentStatus === "Pending_WhatsApp" &&
          b.status !== "Canceled" &&
          b.status !== "No_Show")
      );
    }
    if (filter === "Active") {
      return ["Confirmed", "Checked_In", "Ongoing"].includes(b.status);
    }
    if (filter === "Canceled") {
      return b.status === "Canceled" || b.status === "No_Show";
    }
    return b.status === filter;
  });

  const handleStatusPatch = async (booking, patch) => {
    let cancellationReason;
    if (patch.status === "Canceled" || patch.status === "No_Show") {
      cancellationReason =
        window.prompt(
          `Reason for marking ${booking.bookingRef || "this booking"} as ${
            patch.status
          } (guest will be notified and rooms will be automatically released):`,
          patch.status === "No_Show" ? "Guest did not arrive" : ""
        ) || "";
    }
    try {
      await updateBookingStatus({
        id: booking._id,
        ...patch,
        ...(cancellationReason !== undefined ? { cancellationReason } : {}),
      }).unwrap();
      toast.success("Reservation updated & room inventory synced");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update reservation");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { key: "ALL", label: `All (${bookings.length})` },
          { key: "Pending_Confirmation", label: "Pending WhatsApp Confirm" },
          { key: "Active", label: "Confirmed / Checked-In" },
          { key: "Completed", label: "Completed" },
          { key: "Canceled", label: "Canceled / No-Show" },
        ].map((f) => (
          <Button
            key={f.key}
            size="sm"
            variant={filter === f.key ? "default" : "outline"}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <BookingListSkeleton count={4} />
      ) : filtered.length === 0 ? (
        <Card className="p-8 text-center rounded-2xl border-dashed">
          <p className="text-muted-foreground">
            No reservations found in this filter.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => {
            const guestPhone = (b.phone || "").replace(/[^0-9]/g, "");
            const qty = b.roomsCount || 1;
            const roomLabel = b.roomName || b.roomType;
            const replyGuestWa = guestPhone
              ? `https://wa.me/${guestPhone}?text=${encodeURIComponent(
                  `Hello ${b.firstName}! This is ${
                    b.hotelId?.name || "the hotel"
                  } Reservations Desk regarding your StayLux booking (${
                    b.bookingRef || b._id
                  }) for ${qty} × ${roomLabel}. We have received your booking and are happy to confirm!`
                )}`
              : null;

            const finalAmt = Number(b.finalAmount ?? b.payment) || 0;
            const commAmt = Number(b.commissionAmount) || 0;
            const netAmt = Number(b.hotelNetAmount ?? finalAmt - commAmt) || 0;

            return (
              <Card key={b._id} className="rounded-2xl shadow-sm">
                <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs bg-neutral-100 px-2 py-0.5 rounded font-semibold">
                        {b.bookingRef || b._id.slice(-6)}
                      </span>
                      <span className="font-bold text-base">
                        {b.hotelId?.name || "Property"}
                      </span>
                      <Badge variant="outline" className="capitalize">
                        {qty} × {roomLabel}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={`text-[11px] ${
                          STATUS_BADGE[b.status] || ""
                        }`}
                      >
                        {b.status.replace(/_/g, " ")}
                      </Badge>
                    </div>

                    <p className="text-sm text-neutral-800">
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
                      Guest Total:{" "}
                      <strong className="text-neutral-950">
                        {formatPrice(finalAmt)}
                      </strong>{" "}
                      • StayLux Cut ({b.commissionRate ?? 10}%):{" "}
                      <span className="text-purple-700 font-semibold">
                        {formatPrice(commAmt)}
                      </span>{" "}
                      • Your Net:{" "}
                      <span className="text-emerald-700 font-semibold">
                        {formatPrice(netAmt)}
                      </span>
                      {b.promoCode && (
                        <span className="ml-2 text-amber-700">
                          (Promo: {b.promoCode})
                        </span>
                      )}
                    </p>
                    {b.specialRequests && (
                      <p className="text-xs text-neutral-600 italic">
                        Request: &ldquo;{b.specialRequests}&rdquo;
                      </p>
                    )}
                    {b.cancellationReason && (
                      <p className="text-xs text-red-600">
                        Note ({b.canceledBy || "system"}): {b.cancellationReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                          WhatsApp Guest
                        </a>
                      </Button>
                    )}

                    {b.status === "Pending_Confirmation" && (
                      <>
                        <Button
                          size="sm"
                          onClick={() =>
                            handleStatusPatch(b, { status: "Confirmed" })
                          }
                          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Confirm
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleStatusPatch(b, { status: "Canceled" })
                          }
                          className="text-red-600 border-red-200 hover:bg-red-50 gap-1"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Release Room
                        </Button>
                      </>
                    )}

                    <Select
                      value={b.paymentStatus || "Pending_WhatsApp"}
                      onValueChange={(val) =>
                        handleStatusPatch(b, { paymentStatus: val })
                      }
                    >
                      <SelectTrigger className="w-40 h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Pending_WhatsApp">
                          Pending WhatsApp
                        </SelectItem>
                        <SelectItem value="Pay_At_Hotel">
                          Pay at Hotel
                        </SelectItem>
                        <SelectItem value="Paid">Paid / Verified</SelectItem>
                        <SelectItem value="Refunded">Refunded</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select
                      value={b.status}
                      onValueChange={(val) =>
                        handleStatusPatch(b, { status: val })
                      }
                    >
                      <SelectTrigger className="w-44 h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Pending_Confirmation">
                          Pending Confirmation
                        </SelectItem>
                        <SelectItem value="Confirmed">Confirmed</SelectItem>
                        <SelectItem value="Checked_In">Checked In</SelectItem>
                        <SelectItem value="Completed">Completed</SelectItem>
                        <SelectItem value="Canceled">
                          Canceled (Release Room)
                        </SelectItem>
                        <SelectItem value="No_Show">
                          No-Show (Release Room)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
