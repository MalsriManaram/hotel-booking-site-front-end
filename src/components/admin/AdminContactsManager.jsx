import { useState } from "react";
import { toast } from "sonner";
import { AlertCircle } from "lucide-react";
import { useUpdateContactStatusMutation } from "@/lib/api";
import { BookingListSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function AdminContactsManager({
  contacts = [],
  isLoading,
  isError,
  onRetry,
}) {
  const [filter, setFilter] = useState("ALL");
  const [updateContactStatus] = useUpdateContactStatusMutation();

  const handleToggleContact = async (contact) => {
    const next = contact.status === "resolved" ? "unread" : "resolved";
    try {
      await updateContactStatus({ id: contact._id, status: next }).unwrap();
      toast.success(`Marked inquiry as ${next}`);
    } catch {
      toast.error("Failed to update inquiry");
    }
  };

  const unreadCount = contacts.filter((c) => c.status !== "resolved").length;
  const filtered = contacts.filter((c) => {
    if (filter === "ALL") return true;
    if (filter === "unread") return c.status !== "resolved";
    return c.status === "resolved";
  });

  return (
    <div className="space-y-4">
      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-red-900">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            Could not load customer inquiries from the server.
          </span>
          {onRetry && (
            <Button size="sm" variant="outline" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          { key: "ALL", label: `All (${contacts.length})` },
          { key: "unread", label: `Unread (${unreadCount})` },
          { key: "resolved", label: "Resolved" },
        ].map((f) => (
          <Button
            key={f.key}
            size="sm"
            variant={filter === f.key ? "default" : "outline"}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <BookingListSkeleton count={3} />
      ) : filtered.length === 0 ? (
        <Card className="p-8 text-center rounded-2xl border-dashed">
          <p className="text-muted-foreground">No customer inquiries in this view.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => (
            <Card key={c._id} className="rounded-2xl bg-white">
              <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold">{c.name}</span>
                    <span className="text-xs text-muted-foreground break-all">
                      ({c.email})
                    </span>
                    <Badge
                      variant={c.status === "resolved" ? "secondary" : "default"}
                    >
                      {c.status || "unread"}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-700 break-words whitespace-pre-line">
                    {c.message}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {c.createdAt ? new Date(c.createdAt).toLocaleString() : ""}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <Button size="sm" variant="outline" asChild>
                    <a href={`mailto:${c.email}?subject=Re: Your StayLux Inquiry`}>
                      Reply via Email
                    </a>
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleToggleContact(c)}
                  >
                    {c.status === "resolved" ? "Mark Unread" : "Mark Resolved"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
