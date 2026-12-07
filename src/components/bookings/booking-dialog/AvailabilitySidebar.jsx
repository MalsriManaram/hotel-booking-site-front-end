import { Tag } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function AvailabilitySidebar({
  selectedRoomName,
  bookedDates,
  isDateBooked,
  isPastDate,
  activeOffers,
  onSelectPromoCode,
}) {
  return (
    <div className="md:col-span-2 border-b md:border-b-0 md:border-r border-gray-200 pb-5 md:pb-0 md:pr-5">
      <DialogHeader>
        <DialogTitle className="text-xl font-bold">Room Availability</DialogTitle>
        <DialogDescription className="text-xs text-muted-foreground">
          Showing live inventory for{" "}
          <span className="font-semibold text-gray-800">{selectedRoomName}</span>
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col items-center mt-3 space-y-3">
        <Calendar
          mode="single"
          className="rounded-xl border shadow-sm"
          disabled={(d) => isDateBooked(d) || isPastDate(d)}
          modifiers={{
            booked: bookedDates,
            available: (date) => !isDateBooked(date) && !isPastDate(date),
            past: isPastDate,
          }}
          modifiersClassNames={{
            booked: "bg-red-600 text-white rounded-full pointer-events-none",
            available:
              "bg-emerald-50 text-emerald-800 font-medium rounded-full",
            past: "text-gray-300 pointer-events-none",
          }}
        />
        <div className="flex items-center gap-4 text-xs font-medium text-gray-600">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-200 inline-block" />
            Available
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-600 inline-block" />
            Sold Out
          </span>
        </div>

        {activeOffers.length > 0 && (
          <div className="w-full rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 space-y-1.5">
            <p className="font-semibold flex items-center gap-1">
              <Tag className="h-3.5 w-3.5" /> Tap a Promo Code to Fill:
            </p>
            {activeOffers.slice(0, 6).map((o) => (
              <button
                key={o._id || o.code}
                type="button"
                onClick={() => onSelectPromoCode(o.code)}
                className="block w-full text-left hover:underline"
              >
                • <strong>{o.code}</strong> — {o.discountPercent}% off
                {o.scope === "hotel" ? " [Hotel Exclusive]" : " [StayLux]"}
                {o.minNights > 1 ? ` (${o.minNights}+ nights)` : ""}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
