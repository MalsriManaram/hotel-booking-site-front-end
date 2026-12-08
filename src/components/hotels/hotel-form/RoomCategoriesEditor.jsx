import { BedDouble, DoorOpen, Layers, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const CATEGORY_SUGGESTIONS = [
  "Standard",
  "Single",
  "Double",
  "Twin",
  "Deluxe",
  "Suite",
  "Family",
  "Villa",
  "Cottage",
  "Ocean View",
  "Garden Wing",
  "Penthouse",
];

export default function RoomCategoriesEditor({
  roomOrganizationMode = "categories",
  onModeChange,
  roomCategories = [],
  startingPrice = 0,
  onAdd,
  onUpdate,
  onRemove,
}) {
  const isRoomsOnly = roomOrganizationMode === "rooms_only";

  return (
    <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h3 className="font-bold text-sm text-neutral-950 flex items-center gap-2">
            <BedDouble className="h-4 w-4 text-amber-600" />
            {isRoomsOnly
              ? "Individual Named Rooms & Nightly Pricing (USD)"
              : "Custom Room Categories & Nightly Pricing (USD)"}
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            Hotel starting price automatically syncs to your lowest room rate:{" "}
            <strong className="text-neutral-950 tabular-nums">
              {startingPrice > 0 ? `$${startingPrice} / night` : "—"}
            </strong>
          </p>
        </div>
        {roomCategories.length < 24 && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onAdd}
            className="gap-1.5 bg-white shrink-0 h-8 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            {isRoomsOnly ? "Add Room" : "Add Room Category"}
          </Button>
        )}
      </div>

      {/* Mode Switcher: Categorized vs Rooms Only */}
      {onModeChange && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onModeChange("categories")}
            className={`text-left rounded-xl border p-3 transition-all ${
              !isRoomsOnly
                ? "bg-white border-neutral-950 ring-1 ring-neutral-950 shadow-2xs"
                : "bg-white/60 border-neutral-200 hover:border-neutral-300"
            }`}
          >
            <p className="text-xs font-bold text-neutral-950 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-amber-600" />
              Use Room Categories
            </p>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              Define custom categories for your hotel (e.g. Deluxe, Heritage
              Wing, Pool Villa) with multiple rooms per category.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onModeChange("rooms_only")}
            className={`text-left rounded-xl border p-3 transition-all ${
              isRoomsOnly
                ? "bg-white border-neutral-950 ring-1 ring-neutral-950 shadow-2xs"
                : "bg-white/60 border-neutral-200 hover:border-neutral-300"
            }`}
          >
            <p className="text-xs font-bold text-neutral-950 flex items-center gap-1.5">
              <DoorOpen className="h-3.5 w-3.5 text-emerald-600" />
              Rooms Only (No Categories)
            </p>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              Ideal for boutique hotels, villas &amp; guesthouses without
              categories — list each room by its own name.
            </p>
          </button>
        </div>
      )}

      <datalist id="staylux-room-category-suggestions">
        {CATEGORY_SUGGESTIONS.map((cat) => (
          <option key={cat} value={cat} />
        ))}
      </datalist>

      {/* Rows */}
      <div className="space-y-2.5">
        {roomCategories.map((room, idx) => (
          <div
            key={room.roomKey || idx}
            className="bg-white p-3.5 rounded-xl border border-neutral-200 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              {!isRoomsOnly && (
                <div className="sm:col-span-4">
                  <label className="text-[11px] font-semibold text-neutral-600 block mb-1">
                    Category Name (Customizable)
                  </label>
                  <Input
                    list="staylux-room-category-suggestions"
                    className="h-9 text-xs bg-white"
                    value={room.categoryLabel ?? ""}
                    onChange={(e) =>
                      onUpdate(idx, "categoryLabel", e.target.value)
                    }
                    placeholder="e.g. Deluxe, Ocean Villa, Heritage..."
                  />
                </div>
              )}

              <div className={isRoomsOnly ? "sm:col-span-8" : "sm:col-span-5"}>
                <label className="text-[11px] font-semibold text-neutral-600 block mb-1">
                  {isRoomsOnly ? "Room Name *" : "Room Display Name *"}
                </label>
                <Input
                  className="h-9 text-xs bg-white"
                  value={room.name}
                  onChange={(e) => onUpdate(idx, "name", e.target.value)}
                  placeholder={
                    isRoomsOnly
                      ? "e.g. Room 101 – Lotus, Garden Cottage"
                      : "e.g. Deluxe Ocean View Room"
                  }
                />
              </div>

              <div className={isRoomsOnly ? "sm:col-span-4" : "sm:col-span-3"}>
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
                  max="12"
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
                  {isRoomsOnly ? "Units of This Room" : "Total Rooms in Category"}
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
                  title={isRoomsOnly ? "Remove room" : "Remove category"}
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
