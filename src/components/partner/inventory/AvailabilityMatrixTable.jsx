import { useCurrency } from "@/lib/currency";
import { Card, CardContent } from "@/components/ui/card";

export default function AvailabilityMatrixTable({
  roomTypes,
  calendar,
  daysWindow,
}) {
  const { formatPrice } = useCurrency();

  return (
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
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Low
              Stock
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Sold Out
              / Paused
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
                              {cell.booked > 0 && cell.blocked > 0 ? " " : ""}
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
  );
}
