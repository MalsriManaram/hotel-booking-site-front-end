import { Save } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";

export default function RoomInventoryEditor({
  editableRooms,
  setEditableRooms,
  onSave,
  isSaving,
}) {
  return (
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
            onClick={onSave}
            disabled={isSaving}
            size="sm"
            className="gap-1.5"
          >
            <Save className="h-3.5 w-3.5" />
            {isSaving ? "Saving..." : "Save Inventory"}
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
                          i === idx ? { ...item, price: e.target.value } : item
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
  );
}
