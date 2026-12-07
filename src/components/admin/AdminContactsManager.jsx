import { toast } from "sonner";
import { useUpdateContactStatusMutation } from "@/lib/api";
import { BookingListSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function AdminContactsManager({ contacts = [], isLoading }) {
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

  if (isLoading) {
    return <BookingListSkeleton count={3} />;
  }

  if (contacts.length === 0) {
    return (
      <Card className="p-8 text-center rounded-2xl border-dashed">
        <p className="text-muted-foreground">No customer inquiries yet.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {contacts.map((c) => (
        <Card key={c._id} className="rounded-2xl">
          <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold">{c.name}</span>
                <span className="text-xs text-muted-foreground">
                  ({c.email})
                </span>
                <Badge
                  variant={c.status === "resolved" ? "secondary" : "default"}
                >
                  {c.status || "unread"}
                </Badge>
              </div>
              <p className="text-sm text-gray-700">{c.message}</p>
              <p className="text-xs text-muted-foreground">
                {new Date(c.createdAt).toLocaleString()}
              </p>
            </div>

            <div className="flex gap-2 shrink-0">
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
  );
}
