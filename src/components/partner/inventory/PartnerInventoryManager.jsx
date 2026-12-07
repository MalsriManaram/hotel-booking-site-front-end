import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarOff, Plus, Save, Trash2 } from "lucide-react";
import {
  useGetPartnerHotelInventoryQuery,
  useUpdatePartnerRoomInventoryMutation,
  useCreateRoomBlockMutation,
  useDeleteRoomBlockMutation,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function PartnerInventoryManager({ hotels = [] }) {
  const { formatPrice } = useCurrency();
  const [selectedHotelId, setSelectedHotelId] = useState(
    hotels[0]?._id || ""
  );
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
      if (!blockForm.roomKey && inventory.roomTypes[0]) {
        setBlockForm((p) => ({
          ...p,
          roomKey: inventory.roomTypes[0].roomKey || inventory.roomTypes[0].type,
        }));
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

  const roomTypes = inventory?.roomTypes || [];
  const calendar = inventory?.calendar || [];
  const blocks = inventory?.blocks || [];

  return (
    <div className="space-y-6">
      {/* Property & Window Selector */}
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
        <p className="text-sm text-muted-foreground">
          Loading real-time room inventory...
        </p>
      ) : (
        <>
          {/* 1. Quick Room Count & Price Editor */}
          <Card className="rounded-2xl">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-base">
                    Room Categories &amp; Total Inventory
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Adjust room counts, nightly prices, or pause a room category
                    instantly.
                  </p>
                </div>
                <Button
                  onClick={handleSaveRoomCounts}
                  disabled={isSavingRooms}
                  size="sm"
                  className="gap-1.5"
                >
                  <Save className="h-3.5 w-3.5" />
                  {isSavingRooms ? "Saving..." : "Save Inventory"}
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {editableRooms.map((rt, idx) => (
                  <div
                    key={rt.roomKey || idx}
                    className="border rounded-xl p-3.5 flex flex-col gap-3 bg-neutral-50/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm">{rt.name}</p>
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {rt.type} • key: {rt.roomKey}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          {rt.isActive !== false ? "Active" : "Paused"}
                        </span>
                        <Switch
                          checked={rt.isActive !== false}
                          onCheckedChange={(checked) =>
                            setEditableRooms((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, isActive: checked } : item
                              )
                            )
                          }
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-muted-foreground">
                          Total Rooms
                        </label>
                        <Input
                          type="number"
                          min={0}
                          value={rt.totalRooms}
                          onChange={(e) =>
                            setEditableRooms((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, totalRooms: e.target.value }
                                  : item
                              )
                            )
                          }
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-muted-foreground">
                          Price / Night (USD)
                        </label>
                        <Input
                          type="number"
                          min={1}
                          value={rt.price}
                          onChange={(e) =>
                            setEditableRooms((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, price: e.target.value }
                                  : item
                              )
                            )
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* 2. Manual Block / Stop-Sell Manager */}
          <div className="grid lg:grid-cols-2 gap-4">
            <Card className="rounded-2xl">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <CalendarOff className="h-4 w-4 text-amber-600" />
                  <h3 className="font-bold text-base">
                    Block Rooms / Stop-Sell Dates
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground">
                  Reserve rooms offline for walk-ins, external bookings, or
                  maintenance. Dates are inclusive.
                </p>

                <form onSubmit={handleAddBlock} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold">
                        Room Category
                      </label>
                      <Select
                        value={blockForm.roomKey}
                        onValueChange={(v) =>
                          setBlockForm((p) => ({ ...p, roomKey: v }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Choose room" />
                        </SelectTrigger>
                        <SelectContent>
                          {roomTypes.map((rt) => (
                            <SelectItem
                              key={rt.roomKey || rt.type}
                              value={rt.roomKey || rt.type}
                            >
                              {rt.name} ({rt.totalRooms} total)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold">
                        Rooms to Block
                      </label>
                      <Input
                        type="number"
                        min={1}
                        required
                        value={blockForm.blockedRooms}
                        onChange={(e) =>
                          setBlockForm((p) => ({
                            ...p,
                            blockedRooms: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold">From Date</label>
                      <Input
                        type="date"
                        required
                        value={blockForm.startDate}
                        onChange={(e) =>
                          setBlockForm((p) => ({
                            ...p,
                            startDate: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold">
                        To Date (Inclusive)
                      </label>
                      <Input
                        type="date"
                        required
                        value={blockForm.endDate}
                        onChange={(e) =>
                          setBlockForm((p) => ({
                            ...p,
                            endDate: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold">Reason</label>
                    <Input
                      value={blockForm.reason}
                      onChange={(e) =>
                        setBlockForm((p) => ({ ...p, reason: e.target.value }))
                      }
                      placeholder="Walk-in booking, maintenance, external OTA..."
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={isCreatingBlock}
                    className="w-full gap-1.5"
                  >
                    <Plus className="h-4 w-4" />
                    {isCreatingBlock ? "Blocking..." : "Add Room Block"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="rounded-2xl">
              <CardContent className="p-5 space-y-3">
                <h3 className="font-bold text-base">
                  Active Manual Blocks ({blocks.length})
                </h3>
                {blocks.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-8 text-center">
                    No active manual blocks. All unbooked rooms are open for
                    online guests.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {blocks.map((blk) => {
                      const roomObj = roomTypes.find(
                        (r) => (r.roomKey || r.type) === blk.roomKey
                      );
                      return (
                        <div
                          key={blk._id}
                          className="border rounded-xl p-3 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="space-y-0.5">
                            <p className="font-semibold text-sm">
                              {roomObj?.name || blk.roomKey} —{" "}
                              <span className="text-amber-700">
                                {blk.blockedRooms} room
                                {blk.blockedRooms > 1 ? "s" : ""} blocked
                              </span>
                            </p>
                            <p className="text-muted-foreground">
                              {new Date(blk.startDate).toLocaleDateString()} →{" "}
                              {new Date(blk.endDate).toLocaleDateString()}
                            </p>
                            {blk.reason && (
                              <p className="text-neutral-600">{blk.reason}</p>
                            )}
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteBlock(blk._id)}
                            className="text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 3. Live Availability Calendar Matrix */}
          <Card className="rounded-2xl overflow-hidden">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-bold text-base">
                  Live Daily Availability Matrix ({daysWindow} days)
                </h3>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />{" "}
                    Available
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />{" "}
                    Low Stock
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500" />{" "}
                    Sold Out / Paused
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b bg-neutral-50">
                      <th className="text-left p-2.5 font-semibold sticky left-0 bg-neutral-50 min-w-[160px]">
                        Room Category
                      </th>
                      {calendar.map((day) => (
                        <th
                          key={day.date}
                          className="p-2 text-center font-medium min-w-[68px]"
                        >
                          {day.date.slice(5)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {roomTypes.map((rt) => {
                      const key = rt.roomKey || rt.type;
                      return (
                        <tr key={key} className="border-b last:border-0">
                          <td className="p-2.5 font-semibold sticky left-0 bg-white border-r">
                            <div>{rt.name}</div>
                            <div className="text-[10px] text-muted-foreground font-normal">
                              {formatPrice(rt.price)}/nt • {rt.totalRooms} total
                            </div>
                          </td>
                          {calendar.map((day) => {
                            const cell = day.rooms[key] || {
                              total: rt.totalRooms,
                              booked: 0,
                              blocked: 0,
                              available: rt.totalRooms,
                            };
                            const colorClass =
                              cell.available === 0
                                ? "bg-red-100 text-red-800"
                                : cell.available <= 1
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-50 text-emerald-800";

                            return (
                              <td
                                key={day.date}
                                className="p-1.5 text-center"
                                title={`Booked: ${cell.booked}, Blocked: ${cell.blocked}, Available: ${cell.available}/${cell.total}`}
                              >
                                <div
                                  className={`rounded-lg py-1 px-1.5 font-semibold ${colorClass}`}
                                >
                                  {cell.available}/{cell.total}
                                </div>
                                {(cell.booked > 0 || cell.blocked > 0) && (
                                  <div className="text-[9px] text-muted-foreground mt-0.5">
                                    {cell.booked > 0 ? `B:${cell.booked}` : ""}
                                    {cell.booked > 0 && cell.blocked > 0
                                      ? " "
                                      : ""}
                                    {cell.blocked > 0 ? `X:${cell.blocked}` : ""}
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
