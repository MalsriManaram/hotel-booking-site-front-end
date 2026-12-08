import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, BedDouble, Clock, Send } from "lucide-react";
import { useSubmitPartnerRoomChangesMutation } from "@/lib/api";
import RoomCategoriesEditor from "@/components/hotels/hotel-form/RoomCategoriesEditor";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

function mapRoomsForEditor(rooms = []) {
  return rooms.map((r) => ({
    roomKey: r.roomKey || "",
    type: r.type || "custom",
    categoryLabel:
      r.categoryLabel !== undefined
        ? r.categoryLabel
        : r.type && r.type !== "custom" && r.type !== "room"
        ? r.type.charAt(0).toUpperCase() + r.type.slice(1)
        : "",
    name: r.name || "",
    price: String(r.price ?? ""),
    capacityAdults: String(r.capacityAdults ?? 2),
    capacityChildren: String(r.capacityChildren ?? 1),
    totalRooms: String(r.totalRooms ?? 1),
    isActive: r.isActive !== false,
  }));
}

export default function PartnerRoomSetupDialog({ open, onOpenChange, hotel }) {
  const [submitRoomChanges, { isLoading: isSubmitting }] =
    useSubmitPartnerRoomChangesMutation();

  const [mode, setMode] = useState("categories");
  const [rooms, setRooms] = useState([]);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!open || !hotel) return;
    const pending = hotel.pendingRoomChanges;
    const usePendingDraft =
      pending &&
      ["pending", "rejected"].includes(pending.status) &&
      Array.isArray(pending.roomTypes) &&
      pending.roomTypes.length > 0;

    const initialMode = usePendingDraft
      ? pending.roomOrganizationMode === "rooms_only"
        ? "rooms_only"
        : "categories"
      : hotel.roomOrganizationMode === "rooms_only"
      ? "rooms_only"
      : "categories";

    const sourceRooms = usePendingDraft
      ? pending.roomTypes
      : hotel.roomTypes || [];

    setMode(initialMode);
    setRooms(
      sourceRooms.length > 0
        ? mapRoomsForEditor(sourceRooms)
        : [
            {
              type: initialMode === "rooms_only" ? "room" : "custom",
              categoryLabel: "",
              name: "",
              price: "",
              capacityAdults: "2",
              capacityChildren: "1",
              totalRooms: "1",
              isActive: true,
            },
          ]
    );
    setNote(usePendingDraft ? pending.note || "" : "");
  }, [open, hotel]);

  const startingPrice = useMemo(() => {
    const prices = rooms
      .map((r) => Number(r.price))
      .filter((p) => Number.isFinite(p) && p > 0);
    return prices.length > 0 ? Math.min(...prices) : 0;
  }, [rooms]);

  if (!hotel) return null;

  const pendingStatus = hotel.pendingRoomChanges?.status || "none";

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    if (nextMode === "rooms_only") {
      setRooms((prev) =>
        prev.map((r) => ({ ...r, type: "room", categoryLabel: "" }))
      );
    }
  };

  const handleUpdate = (idx, field, value) => {
    setRooms((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        if (field === "categoryLabel") {
          return {
            ...item,
            categoryLabel: value,
            type:
              value
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "") || "custom",
          };
        }
        return { ...item, [field]: value };
      })
    );
  };

  const handleAdd = () => {
    const isRoomsOnly = mode === "rooms_only";
    setRooms((prev) => [
      ...prev,
      {
        type: isRoomsOnly ? "room" : "custom",
        categoryLabel: "",
        name: "",
        price: startingPrice > 0 ? String(startingPrice) : "",
        capacityAdults: "2",
        capacityChildren: "1",
        totalRooms: isRoomsOnly ? "1" : "2",
        isActive: true,
      },
    ]);
  };

  const handleRemove = (idx) => {
    if (rooms.length <= 1) {
      toast.error(
        mode === "rooms_only"
          ? "A hotel must keep at least one room."
          : "A hotel must keep at least one room category."
      );
      return;
    }
    setRooms((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const isRoomsOnly = mode === "rooms_only";
    const normalized = rooms.map((r) => {
      const cleanCategory = isRoomsOnly ? "" : String(r.categoryLabel || "").trim();
      return {
        ...(r.roomKey ? { roomKey: r.roomKey } : {}),
        type: isRoomsOnly
          ? "room"
          : cleanCategory
          ? cleanCategory
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-+|-+$/g, "") || "custom"
          : r.type || "custom",
        categoryLabel: cleanCategory,
        name: String(r.name || "").trim(),
        price: Number(r.price),
        capacityAdults: Math.max(1, Number(r.capacityAdults) || 2),
        capacityChildren: Math.max(0, Number(r.capacityChildren) || 0),
        totalRooms: Math.max(0, Number(r.totalRooms ?? 1)),
        isActive: r.isActive !== false,
      };
    });

    const invalid = normalized.find(
      (r) => !r.name || !Number.isFinite(r.price) || r.price < 1
    );
    if (normalized.length === 0 || invalid) {
      toast.error(
        isRoomsOnly
          ? "Enter a valid room name and nightly price ($1+) for every room."
          : "Enter a valid name and nightly price ($1+) for every room category."
      );
      return;
    }

    const uniqueNames = new Set(normalized.map((r) => r.name.toLowerCase()));
    if (uniqueNames.size !== normalized.length) {
      toast.error("Please give each room / category a distinct name.");
      return;
    }

    try {
      const res = await submitRoomChanges({
        id: hotel._id,
        roomOrganizationMode: mode,
        roomTypes: normalized,
        note: note.trim(),
      }).unwrap();
      toast.success(
        res?.message || "Room changes submitted for StayLux Admin approval!"
      );
      onOpenChange?.(false);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to submit room changes");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !isSubmitting && onOpenChange?.(v)}>
      <DialogContent className="max-w-4xl w-11/12 max-h-[90vh] overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <BedDouble className="h-4 w-4 text-amber-600 shrink-0" />
            <span>Edit Rooms &amp; Categories — {hotel.name}</span>
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            Customize room categories or switch to individual named rooms (no
            categories). Changes require StayLux Admin approval — your existing
            approved rooms stay live and bookable while under review.
          </DialogDescription>
        </DialogHeader>

        {pendingStatus === "pending" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 flex items-start gap-2">
            <Clock className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <p>
              <strong>Update Pending Admin Review:</strong> Your last submitted
              draft is loaded below. Submitting again will replace your pending
              request.
            </p>
          </div>
        )}

        {pendingStatus === "rejected" && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Previous Room Update Needs Revision</p>
              {hotel.pendingRoomChanges?.rejectionReason && (
                <p className="mt-0.5">
                  <strong>Admin Note:</strong>{" "}
                  {hotel.pendingRoomChanges.rejectionReason}
                </p>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <RoomCategoriesEditor
            roomOrganizationMode={mode}
            onModeChange={handleModeChange}
            roomCategories={rooms}
            startingPrice={startingPrice}
            onAdd={handleAdd}
            onUpdate={handleUpdate}
            onRemove={handleRemove}
          />

          <div className="space-y-1">
            <label className="text-xs font-semibold text-neutral-800 block">
              Note to StayLux Admin (Optional)
            </label>
            <Textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Explain any renamed rooms, seasonal pricing updates, or new categories..."
              className="text-xs"
            />
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange?.(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-neutral-950 hover:bg-neutral-800 text-white gap-1.5"
            >
              <Send className="h-3.5 w-3.5" />
              {isSubmitting
                ? "Submitting for Approval..."
                : "Submit Changes for Admin Approval"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
