import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { useUpdateBookingStatusAdminMutation } from "@/lib/api";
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

export default function AdminBookingsManager({ bookings = [], isLoading }) {
  const { formatPrice } = useCurrency();
  const [bookingFilter, setBookingFilter] = useState("ALL");
  const [updateBookingStatus] = useUpdateBookingStatusAdminMutation();

  const handleBookingChange = async (id, patch) => {
    try {
      await updateBookingStatus({ id, ...patch }).unwrap();
      toast.success("Booking updated");
    } catch {
      toast.error("Failed to update booking");
    }
  };

  const filteredBookings = bookings.filter((b) => {
    if (bookingFilter === "ALL") return true;
    if (bookingFilter === "Pending_WhatsApp") {
      return (
        b.paymentStatus === "Pending_WhatsApp" &&
        b.status !== "Canceled" &&
        b.status !== "No_Show"
      );
    }
    return b.status === bookingFilter;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { key: "ALL", label: "All Bookings" },
          { key: "Pending_WhatsApp", label: "WhatsApp Pending" },
          { key: "Confirmed", label: "Confirmed" },
          { key: "Ongoing", label: "Ongoing" },
          { key: "Completed", label: "Completed" },
          { key: "Canceled", label: "Canceled" },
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
                  `Hello ${b.firstName}! Your StayLux booking (${
                    b.bookingRef || b._id
                  }) at ${
                    b.hotelId?.name || "our property"
                  } is confirmed. Let us know if you need anything before check-in!`
                )}`
              : null;

            return (
              <Card key={b._id} className="rounded-2xl shadow-sm">
                <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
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
                      {b.commissionAmount > 0 && (
                        <Badge variant="secondary" className="text-[10px]">
                          Cut ({b.commissionRate ?? 10}%):{" "}
                          {formatPrice(b.commissionAmount)} •{" "}
                          {b.commissionStatus || "Pending"}
                        </Badge>
                      )}
                      {b.status !== "Canceled" && b.status !== "No_Show" && (
                        <Badge
                          variant="outline"
                          className={
                            b.adminConfirmed
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200 text-[10px]"
                              : "bg-amber-50 text-amber-800 border-amber-200 text-[10px]"
                          }
                        >
                          {b.adminConfirmed
                            ? "Admin Confirmed (Points Credited)"
                            : "Awaiting Admin Confirmation"}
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
                      {b.adults} Adults, {b.children} Children • Total:{" "}
                      <strong className="text-gray-900">
                        {formatPrice(b.payment)}
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!b.adminConfirmed &&
                      b.status !== "Canceled" &&
                      b.status !== "No_Show" && (
                        <Button
                          size="sm"
                          onClick={() =>
                            handleBookingChange(b._id, {
                              adminConfirmed: true,
                              status:
                                b.status === "Pending_Confirmation"
                                  ? "Confirmed"
                                  : b.status,
                            })
                          }
                          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Confirm Booking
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
                          Message Guest
                        </a>
                      </Button>
                    )}

                    <Select
                      value={b.paymentStatus || "Pending_WhatsApp"}
                      onValueChange={(val) =>
                        handleBookingChange(b._id, { paymentStatus: val })
                      }
                    >
                      <SelectTrigger className="w-44 h-9 text-xs">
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
                        handleBookingChange(b._id, { status: val })
                      }
                    >
                      <SelectTrigger className="w-36 h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Pending_Confirmation">
                          Pending Confirm
                        </SelectItem>
                        <SelectItem value="Confirmed">Confirmed</SelectItem>
                        <SelectItem value="Checked_In">Checked In</SelectItem>
                        <SelectItem value="Ongoing">Ongoing</SelectItem>
                        <SelectItem value="Completed">Completed</SelectItem>
                        <SelectItem value="Canceled">Canceled</SelectItem>
                        <SelectItem value="No_Show">No-Show</SelectItem>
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
