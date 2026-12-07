import { CheckCircle2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function BookingConfirmationView({
  hotel,
  confirmedOrder,
  formatPrice,
  onViewBookings,
}) {
  return (
    <div className="py-6 px-4 text-center space-y-5 max-w-lg mx-auto">
      <div className="w-16 h-16 rounded-full bg-green-100 text-green-600 flex items-center justify-center mx-auto">
        <CheckCircle2 className="h-9 w-9" />
      </div>
      <h3 className="text-2xl font-bold">Reservation Confirmed!</h3>
      <p className="text-sm text-muted-foreground">
        Reference:{" "}
        <span className="font-mono font-bold text-black">
          {confirmedOrder.booking?.bookingRef}
        </span>
      </p>

      <div className="bg-gray-50 border rounded-xl p-4 text-left text-sm space-y-1.5">
        <p>
          <strong>Hotel:</strong> {hotel?.name}
        </p>
        <p>
          <strong>Room:</strong> {confirmedOrder.roomsCount || 1} ×{" "}
          {confirmedOrder.roomName} ({confirmedOrder.nights} night
          {confirmedOrder.nights > 1 ? "s" : ""})
        </p>
        <p>
          <strong>Total Amount:</strong> {formatPrice(confirmedOrder.totalPrice)}
        </p>
        <p>
          <strong>Checkout Method:</strong>{" "}
          {confirmedOrder.booking?.paymentMethod === "whatsapp"
            ? `Direct Hotel WhatsApp (${hotel?.name})`
            : "Pay at Property"}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
        {confirmedOrder.whatsappOrderUrl && (
          <Button
            asChild
            className="bg-green-600 hover:bg-green-700 text-white gap-2"
          >
            <a
              href={confirmedOrder.whatsappOrderUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="h-4 w-4" />
              Message {hotel?.name} on WhatsApp
            </a>
          </Button>
        )}
        <Button variant="outline" onClick={onViewBookings}>
          View in My Bookings
        </Button>
      </div>
    </div>
  );
}
