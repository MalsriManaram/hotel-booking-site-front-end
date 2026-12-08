import { BedDouble, Save } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";

export default function RoomInventoryEditor({
  roomOrganizationMode = "categories",
  editableRooms,
  setEditableRooms,
  onSave,
  onOpenRoomSetup,
  isSaving,
}) {
  const isRoomsOnly = roomOrganizationMode === "rooms_only";

  return (
    <Card className="rounded-2xl">
      <CardContent className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-base">
              {isRoomsOnly
                ? "Instant Room Availability (Named Rooms)"
                : "Instant Room Availability & Counts"}
            </h3>
            <p className="text-xs text-muted-foreground">
              Adjust available room counts or pause/unpause rooms immediately.
              To rename rooms, change categories, or update pricing, use{" "}
              <strong>Edit Rooms &amp; Categories</strong> (requires Admin
              approval).
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onOpenRoomSetup && (
              <Button
                type="button"
                variant="outline"
                onClick={onOpenRoomSetup}
                size="sm"
                className="gap-1.5 text-xs"
              >
                <BedDouble className="h-3.5 w-3.5 text-amber-600" />
                Edit Rooms / Prices
              </Button>
            )}
            <Button
              onClick={onSave}
              disabled={isSaving}
              size="sm"
              className="gap-1.5"
            >
              <Save className="h-3.5 w-3.5" />
              {isSaving ? "Saving..." : "Save Availability"}
            </Button>
          </div>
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
                  <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                    {!isRoomsOnly && (rt.categoryLabel || rt.type) && (
                      <Badge variant="outline" className="text-[10px] capitalize">
                        {rt.categoryLabel || rt.type}
                      </Badge>
                    )}
                    <Badge variant="secondary" className="text-[10px] font-mono">
                      ${rt.price} / night
                    </Badge>
                  </div>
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

              <div>
                <label className="text-[11px] font-semibold text-muted-foreground">
                  {isRoomsOnly
                    ? "Available Units (Instant)"
                    : "Total Available Rooms (Instant)"}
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
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
