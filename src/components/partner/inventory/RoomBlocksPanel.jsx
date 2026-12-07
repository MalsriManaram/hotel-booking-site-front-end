import { CalendarOff, Plus, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function RoomBlocksPanel({
  roomTypes,
  blocks,
  blockForm,
  setBlockForm,
  onAddBlock,
  onDeleteBlock,
  isCreating,
}) {
  return (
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

          <form onSubmit={onAddBlock} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold">Room Category</label>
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
                <label className="text-xs font-semibold">Rooms to Block</label>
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
                    setBlockForm((p) => ({ ...p, startDate: e.target.value }))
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
                    setBlockForm((p) => ({ ...p, endDate: e.target.value }))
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

            <Button type="submit" disabled={isCreating} className="w-full gap-1.5">
              <Plus className="h-4 w-4" />
              {isCreating ? "Blocking..." : "Add Room Block"}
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
              No active manual blocks. All unbooked rooms are open for online
              guests.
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
                      onClick={() => onDeleteBlock(blk._id)}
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
  );
}
