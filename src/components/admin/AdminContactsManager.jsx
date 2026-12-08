import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Mail, RotateCcw } from "lucide-react";
import { useUpdateContactStatusMutation } from "@/lib/api";
import {
  FilamentBadge,
  FilamentTable,
} from "@/components/portal/FilamentTable";
import { Button } from "@/components/ui/button";

export default function AdminContactsManager({
  contacts = [],
  isLoading,
  isError,
  onRetry,
}) {
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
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
  const resolvedCount = contacts.length - unreadCount;
  const normalizedSearch = search.trim().toLowerCase();

  const filtered = contacts.filter((c) => {
    if (filter === "unread" && c.status === "resolved") return false;
    if (filter === "resolved" && c.status !== "resolved") return false;
    if (!normalizedSearch) return true;
    return [c.name, c.email, c.message]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(normalizedSearch);
  });

  const tabs = [
    { id: "ALL", label: "All", count: contacts.length },
    { id: "unread", label: "Unread", count: unreadCount, tone: "warning" },
    { id: "resolved", label: "Resolved", count: resolvedCount, tone: "success" },
  ];

  const columns = [
    { key: "sender", label: "Sender" },
    { key: "message", label: "Inquiry Message" },
    { key: "date", label: "Received" },
    { key: "status", label: "Status" },
    { key: "actions", label: "Actions", align: "right" },
  ];

  return (
    <FilamentTable
      title="Guest & Contact Inquiries"
      description="Respond to messages submitted via the StayLux contact desk."
      tabs={tabs}
      activeTab={filter}
      onTabChange={setFilter}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search sender, email, or message..."
      columns={columns}
      rows={filtered}
      isLoading={isLoading}
      isError={isError}
      errorMessage="Could not load customer inquiries from the server."
      onRetry={onRetry}
      emptyTitle="No customer inquiries found"
      emptyDescription="No messages match the current filter."
      renderRow={(c) => {
        const isResolved = c.status === "resolved";
        return (
          <>
            <td className="px-4 py-3.5 min-w-[180px]">
              <p className="font-semibold text-neutral-950">{c.name}</p>
              <p className="text-[11px] text-neutral-500 break-all">
                {c.email}
              </p>
            </td>

            <td className="px-4 py-3.5 max-w-[380px]">
              <p className="text-neutral-700 whitespace-pre-line line-clamp-3">
                {c.message}
              </p>
            </td>

            <td className="px-4 py-3.5 whitespace-nowrap text-[11px] text-neutral-500 tabular-nums">
              {c.createdAt ? new Date(c.createdAt).toLocaleString() : "—"}
            </td>

            <td className="px-4 py-3.5 whitespace-nowrap">
              <FilamentBadge tone={isResolved ? "success" : "warning"}>
                {isResolved ? "Resolved" : "Unread"}
              </FilamentBadge>
            </td>

            <td className="px-4 py-3.5 text-right whitespace-nowrap">
              <div className="inline-flex items-center justify-end gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  asChild
                  className="h-7 px-2.5 text-[11px] rounded-md gap-1"
                >
                  <a
                    href={`mailto:${c.email}?subject=Re: Your StayLux Inquiry`}
                  >
                    <Mail className="h-3 w-3" />
                    Reply
                  </a>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleToggleContact(c)}
                  className="h-7 px-2.5 text-[11px] rounded-md gap-1 text-neutral-700 hover:bg-neutral-100"
                >
                  {isResolved ? (
                    <>
                      <RotateCcw className="h-3 w-3" />
                      Reopen
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                      Resolve
                    </>
                  )}
                </Button>
              </div>
            </td>
          </>
        );
      }}
    />
  );
}
