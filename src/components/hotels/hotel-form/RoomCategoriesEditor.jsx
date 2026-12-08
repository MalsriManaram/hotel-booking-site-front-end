import { BedDouble, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const ROOM_TYPE_OPTIONS = [
  { value: "single", label: "Single", defaultName: "Classic Single Room" },
  { value: "double", label: "Double", defaultName: "Superior Double Room" },
  { value: "twin", label: "Twin", defaultName: "Twin Standard Room" },
  { value: "deluxe", label: "Deluxe", defaultName: "Deluxe Panoramic Room" },
  { value: "suite", label: "Suite", defaultName: "Executive Luxury Suite" },
  { value: "family", label: "Family", defaultName: "Family Connecting Room" },
  { value: "villa", label: "Villa", defaultName: "Private Pool Villa" },
  { value: "custom", label: "Custom", defaultName: "Signature Room" },
];

export default function RoomCategoriesEditor({
  roomCategories,
  startingPrice,
  onAdd,
  onUpdate,
  onRemove,
}) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h3 className="font-bold text-sm text-neutral-950 flex items-center gap-2">
            <BedDouble className="h-4 w-4 text-amber-600" />
            Room Categories &amp; Nightly Pricing (USD)
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            Hotel starting price automatically syncs to your lowest room rate:{" "}
            <strong className="text-neutral-950 tabular-nums">
              {startingPrice > 0 ? `$${startingPrice} / night` : "—"}
            </strong>
          </p>
        </div>
        {roomCategories.length < 12 && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onAdd}
            className="gap-1.5 bg-white shrink-0 h-8 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add Room Category
          </Button>
        )}
      </div>

      <div className="space-y-2.5">
        {roomCategories.map((room, idx) => (
          <div
            key={idx}
            className="bg-white p-3.5 rounded-xl border border-neutral-200 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-3">
                <label className="text-[11px] font-semibold text-neutral-600 block mb-1">
                  Category Type
                </label>
                <Select
                  value={room.type}
                  onValueChange={(val) => onUpdate(idx, "type", val)}
                >
                  <SelectTrigger className="h-9 text-xs bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROOM_TYPE_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="sm:col-span-6">
                <label className="text-[11px] font-semibold text-neutral-600 block mb-1">
                  Room Display Name *
                </label>
                <Input
                  className="h-9 text-xs bg-white"
                  value={room.name}
                  onChange={(e) => onUpdate(idx, "name", e.target.value)}
                  placeholder="Deluxe Ocean View Room"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="text-[11px] font-semibold text-neutral-600 block mb-1">
                  Nightly Price (USD) *
                </label>
                <Input
                  type="number"
                  min="1"
                  className="h-9 text-xs bg-white tabular-nums"
                  value={room.price}
                  onChange={(e) => onUpdate(idx, "price", e.target.value)}
                  placeholder="180"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end pt-2 border-t border-neutral-100">
              <div className="sm:col-span-3">
                <label className="text-[11px] font-semibold text-neutral-600 block mb-1">
                  Max Adults
                </label>
                <Input
                  type="number"
                  min="1"
                  max="10"
                  className="h-9 text-xs bg-white tabular-nums"
                  value={room.capacityAdults}
                  onChange={(e) =>
                    onUpdate(idx, "capacityAdults", e.target.value)
                  }
                />
              </div>

              <div className="sm:col-span-3">
                <label className="text-[11px] font-semibold text-neutral-600 block mb-1">
                  Max Children
                </label>
                <Input
                  type="number"
                  min="0"
                  max="10"
                  className="h-9 text-xs bg-white tabular-nums"
                  value={room.capacityChildren}
                  onChange={(e) =>
                    onUpdate(idx, "capacityChildren", e.target.value)
                  }
                />
              </div>

              <div className="sm:col-span-4">
                <label className="text-[11px] font-semibold text-neutral-600 block mb-1">
                  Total Rooms in Category
                </label>
                <Input
                  type="number"
                  min="0"
                  className="h-9 text-xs bg-white tabular-nums"
                  value={room.totalRooms}
                  onChange={(e) => onUpdate(idx, "totalRooms", e.target.value)}
                />
              </div>

              <div className="col-span-2 sm:col-span-2 flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => onRemove(idx)}
                  className="h-9 px-2.5 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 gap-1"
                  title="Remove category"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="sm:hidden">Remove</span>
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
