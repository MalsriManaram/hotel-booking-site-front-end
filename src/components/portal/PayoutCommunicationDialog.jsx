import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, MessageCircle, Send } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FilamentBadge } from "@/components/portal/FilamentTable";

const PAYOUT_TONE = {
  Pending_Payment: "neutral",
  Escrow_Held: "info",
  Payable: "warning",
  Overdue: "danger",
  Paid_To_Hotel: "success",
  Voided: "neutral",
};

export default function PayoutCommunicationDialog({
  open,
  onOpenChange,
  role = "partner", // "partner" | "admin"
  booking,
  netAmountFormatted,
  adminWhatsappDigits = "",
  isSending = false,
  onSendMessage,
}) {
  const [draft, setDraft] = useState("");

  if (!booking) return null;

  const messages = Array.isArray(booking.payoutMessages)
    ? booking.payoutMessages
    : [];
  const legacyNote =
    messages.length === 0 && booking.payoutDisputeNote
      ? [
          {
            senderRole: "partner",
            senderName: booking.hotelName || booking.hotelId?.name || "Partner",
            message: booking.payoutDisputeNote,
            createdAt: booking.lastPayoutReminderAt || booking.updatedAt,
          },
        ]
      : [];
  const thread = [...legacyNote, ...messages];

  const isOverdue = booking.payoutStatus === "Overdue";
  const bookingRef = booking.bookingRef || booking._id?.slice(-6) || "";
  const hotelName = booking.hotelName || booking.hotelId?.name || "Property";

  const whatsappUrl =
    role === "partner" && String(adminWhatsappDigits).replace(/[^0-9]/g, "").length >= 7
      ? `https://wa.me/${String(adminWhatsappDigits).replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
          `Hello StayLux Finance Admin! Following up on ${
            isOverdue ? "OVERDUE " : ""
          }hotel payout for booking ${bookingRef} (${hotelName}) — Net Payout: ${
            netAmountFormatted || `$${booking.hotelNetAmount || 0}`
          }. Please share a payment update.`
        )}`
      : "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) {
      toast.error("Please enter your message first.");
      return;
    }
    const ok = await onSendMessage?.(text);
    if (ok !== false) {
      setDraft("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !isSending && onOpenChange?.(v)}>
      <DialogContent className="max-w-lg rounded-2xl max-h-[88vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            {isOverdue ? (
              <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
            ) : (
              <MessageCircle className="h-4 w-4 text-amber-600 shrink-0" />
            )}
            <span>
              {role === "partner"
                ? `Late Payment Communication — ${bookingRef}`
                : `Partner Payout Messages — ${bookingRef}`}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs flex flex-wrap items-center gap-2 pt-1">
            <span>{hotelName}</span>
            <span>·</span>
            <strong className="text-emerald-700">{netAmountFormatted}</strong>
            <FilamentBadge tone={PAYOUT_TONE[booking.payoutStatus] || "neutral"}>
              {(booking.payoutStatus || "Pending_Payment").replace(/_/g, " ")}
            </FilamentBadge>
            {booking.payoutDueDate && (
              <span className="text-neutral-500">
                Due: {new Date(booking.payoutDueDate).toLocaleString()}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        {/* Thread history */}
        <div className="flex-1 min-h-[160px] max-h-[280px] overflow-y-auto rounded-xl border bg-neutral-50/70 p-3 space-y-2.5">
          {thread.length === 0 ? (
            <div className="text-center py-8 text-xs text-neutral-500 space-y-1">
              <p className="font-medium text-neutral-700">No messages yet</p>
              <p>
                {role === "partner"
                  ? "Send a message below to notify StayLux Admin about this late or pending payout. Admin will also receive an automated email alert."
                  : "Send a status update to the hotel partner regarding this payout."}
              </p>
            </div>
          ) : (
            thread.map((msg, idx) => {
              const isSelf = msg.senderRole === role;
              return (
                <div
                  key={`${msg.createdAt || idx}-${idx}`}
                  className={`flex flex-col ${
                    isSelf ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                      msg.senderRole === "admin"
                        ? "bg-neutral-900 text-white"
                        : "bg-white border border-amber-200 text-neutral-900"
                    }`}
                  >
                    <p className="text-[10px] font-bold opacity-75 mb-0.5">
                      {msg.senderRole === "admin"
                        ? "StayLux Admin"
                        : msg.senderName || "Hotel Partner"}
                    </p>
                    <p className="whitespace-pre-wrap">{msg.message}</p>
                    {msg.createdAt && (
                      <p className="text-[9px] opacity-60 mt-1 text-right">
                        {new Date(msg.createdAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Message composer */}
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <Textarea
            rows={3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              role === "partner"
                ? `Write to StayLux Admin about late payout for ${bookingRef}...`
                : `Reply to ${hotelName} with payout status or ETA...`
            }
            className="text-xs"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            {whatsappUrl ? (
              <Button
                type="button"
                asChild
                size="sm"
                variant="outline"
                className="border-emerald-300 text-emerald-700 hover:bg-emerald-50 gap-1.5 text-xs"
              >
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp Admin
                </a>
              </Button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isSending}
                onClick={() => onOpenChange?.(false)}
              >
                Close
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSending || !draft.trim()}
                className="bg-neutral-950 hover:bg-neutral-800 text-white gap-1.5 text-xs"
              >
                <Send className="h-3.5 w-3.5" />
                {isSending
                  ? "Sending..."
                  : role === "partner"
                  ? "Send to Admin"
                  : "Send Reply"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
