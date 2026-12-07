import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  useGetPartnerHotelInventoryQuery,
  useUpdatePartnerRoomInventoryMutation,
  useCreateRoomBlockMutation,
  useDeleteRoomBlockMutation,
} from "@/lib/api";
import { InventorySkeleton } from "@/components/common/skeletons";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import RoomInventoryEditor from "./RoomInventoryEditor";
import RoomBlocksPanel from "./RoomBlocksPanel";
import AvailabilityMatrixTable from "./AvailabilityMatrixTable";

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function PartnerInventoryManager({ hotels = [] }) {
  const [selectedHotelId, setSelectedHotelId] = useState(hotels[0]?._id || "");
  const [daysWindow, setDaysWindow] = useState("14");
  const [editableRooms, setEditableRooms] = useState([]);

  const [blockForm, setBlockForm] = useState({
    roomKey: "",
    startDate: todayIso(),
    endDate: todayIso(),
    blockedRooms: "1",
    reason: "Walk-in / Offline booking",
  });

  useEffect(() => {
    if (!selectedHotelId && hotels.length > 0) {
      setSelectedHotelId(hotels[0]._id);
    }
  }, [hotels, selectedHotelId]);

  const { data: inventory, isLoading } = useGetPartnerHotelInventoryQuery(
    { id: selectedHotelId, days: Number(daysWindow) || 14 },
    { skip: !selectedHotelId }
  );

  const [updateRooms, { isLoading: isSavingRooms }] =
    useUpdatePartnerRoomInventoryMutation();
  const [createBlock, { isLoading: isCreatingBlock }] =
    useCreateRoomBlockMutation();
  const [deleteBlock] = useDeleteRoomBlockMutation();

  useEffect(() => {
    if (inventory?.roomTypes) {
      setEditableRooms(
        inventory.roomTypes.map((rt) => ({
          ...rt,
          price: String(rt.price),
          totalRooms: String(rt.totalRooms),
        }))
      );
      if (inventory.roomTypes.length > 0) {
        const validKeys = inventory.roomTypes.map((rt) => rt.roomKey || rt.type);
        const firstKey = validKeys[0];
        setBlockForm((p) =>
          p.roomKey && validKeys.includes(p.roomKey)
            ? p
            : { ...p, roomKey: firstKey }
        );
      }
    }
  }, [inventory]);

  if (!hotels.length) {
    return (
      <Card className="p-8 text-center rounded-2xl border-dashed">
        <p className="text-sm text-muted-foreground">
          Add a property first to manage its live room inventory and date blocks.
        </p>
      </Card>
    );
  }

  const handleSaveRoomCounts = async () => {
    try {
      const payload = editableRooms.map((r) => ({
        roomKey: r.roomKey,
        type: r.type || "custom",
        name: r.name,
        description: r.description || "",
        price: Number(r.price),
        capacityAdults: Number(r.capacityAdults) || 2,
        capacityChildren: Number(r.capacityChildren) || 0,
        totalRooms: Math.max(0, Number(r.totalRooms) || 0),
        isActive: r.isActive !== false,
      }));
      await updateRooms({ id: selectedHotelId, roomTypes: payload }).unwrap();
      toast.success("Room inventory & nightly rates updated!");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save room inventory");
    }
  };

  const handleAddBlock = async (e) => {
    e.preventDefault();
    if (!blockForm.roomKey) {
      toast.error("Select a room category to block");
      return;
    }
    try {
      await createBlock({
        id: selectedHotelId,
        roomKey: blockForm.roomKey,
        startDate: blockForm.startDate,
        endDate: blockForm.endDate,
        blockedRooms: Number(blockForm.blockedRooms) || 1,
        reason: blockForm.reason,
      }).unwrap();
      toast.success("Room block added — availability updated automatically!");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to add block");
    }
  };

  const handleDeleteBlock = async (blockId) => {
    try {
      await deleteBlock({ id: selectedHotelId, blockId }).unwrap();
      toast.success("Block removed — rooms released back to availability");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to remove block");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <Select value={selectedHotelId} onValueChange={setSelectedHotelId}>
            <SelectTrigger className="w-72">
              <SelectValue placeholder="Select property" />
            </SelectTrigger>
            <SelectContent>
              {hotels.map((h) => (
                <SelectItem key={h._id} value={h._id}>
                  {h.name} ({h.location})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={daysWindow} onValueChange={setDaysWindow}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="14">Next 14 Days</SelectItem>
              <SelectItem value="30">Next 30 Days</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <p className="text-xs text-muted-foreground">
          Availability auto-updates on every booking &amp; cancellation:
          <strong className="ml-1 text-neutral-900">
            Available = Total − Booked − Manual Blocks
          </strong>
        </p>
      </div>

      {isLoading ? (
        <InventorySkeleton />
      ) : (
        <>
          <RoomInventoryEditor
            editableRooms={editableRooms}
            setEditableRooms={setEditableRooms}
            onSave={handleSaveRoomCounts}
            isSaving={isSavingRooms}
          />
          <RoomBlocksPanel
            roomTypes={inventory?.roomTypes || []}
            blocks={inventory?.blocks || []}
            blockForm={blockForm}
            setBlockForm={setBlockForm}
            onAddBlock={handleAddBlock}
            onDeleteBlock={handleDeleteBlock}
            isCreating={isCreatingBlock}
          />
          <AvailabilityMatrixTable
            roomTypes={inventory?.roomTypes || []}
            calendar={inventory?.calendar || []}
            daysWindow={daysWindow}
          />
        </>
      )}
    </div>
  );
}
