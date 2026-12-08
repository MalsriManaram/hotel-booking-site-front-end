import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, MessageCircle, Upload } from "lucide-react";
import { compressImageFile } from "@/lib/imageUtils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminGuestSlipUploadDialog({
  open,
  onOpenChange,
  booking,
  amountFormatted,
  confirmOnSave = true,
  isSubmitting = false,
  onSubmit,
}) {
  const [slipImage, setSlipImage] = useState("");
  const [reference, setReference] = useState("");

  useEffect(() => {
    if (open && booking) {
      setSlipImage(booking.paymentProofImage || "");
      setReference(booking.paymentReference || "");
    }
  }, [open, booking]);

  if (!booking) return null;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setSlipImage(compressed);
      toast.success("Guest WhatsApp bank slip attached");
    } catch {
      toast.error("Could not process bank slip image");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!slipImage) {
      toast.error(
        "Please upload the guest's bank transfer slip image received via WhatsApp."
      );
      return;
    }
    await onSubmit?.({
      paymentProofImage: slipImage,
      paymentReference: reference.trim(),
      paymentProofSource: "admin_whatsapp",
      confirmOnSave,
    });
  };

  const bookingRef = booking.bookingRef || booking._id?.slice(-6) || "";

  return (
    <Dialog open={open} onOpenChange={(v) => !isSubmitting && onOpenChange?.(v)}>
      <DialogContent className="max-w-lg rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <MessageCircle className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              {confirmOnSave
                ? `Upload WhatsApp Slip & Confirm — ${bookingRef}`
                : `Upload Guest Bank Slip — ${bookingRef}`}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            {confirmOnSave
              ? "A guest bank transfer slip is required before confirming payment. Upload the bank slip photo received from the guest on WhatsApp to save it to the Reservations table and confirm this booking."
              : "Attach or update the guest's bank transfer slip received via WhatsApp so it stays archived in the Reservations table for investigation."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border bg-neutral-50 p-3 text-xs grid sm:grid-cols-2 gap-1.5">
          <p>
            <strong>Guest:</strong> {booking.firstName} {booking.lastName}
          </p>
          <p>
            <strong>Property:</strong> {booking.hotelId?.name || "Property"}
          </p>
          <p>
            <strong>Booking Ref:</strong>{" "}
            <span className="font-mono font-bold">{bookingRef}</span>
          </p>
          <p>
            <strong>Total Due:</strong>{" "}
            <strong className="text-neutral-950">{amountFormatted}</strong>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-neutral-800 block">
              Guest Bank Slip Image (from WhatsApp) * (Required)
            </label>
            <label className="flex items-center justify-center gap-2 h-10 px-3 rounded-lg border border-dashed border-emerald-400 bg-emerald-50/40 text-xs font-medium text-neutral-800 hover:bg-emerald-50 cursor-pointer">
              <Upload className="h-4 w-4 text-emerald-700" />
              <span>
                {slipImage
                  ? "Bank Slip Attached ✓ (Click to Change)"
                  : "Upload Guest's WhatsApp Bank Slip Image *"}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            {slipImage && (
              <div className="flex items-center gap-3 p-2 rounded-lg border bg-neutral-50">
                <img
                  src={slipImage}
                  alt="Guest bank slip preview"
                  className="h-16 w-24 object-cover rounded border"
                />
                <div className="text-xs text-neutral-600 flex-1">
                  <p className="font-semibold text-neutral-900">
                    WhatsApp slip ready
                  </p>
                  <p>
                    Will be stored in the Reservations table for future
                    investigation.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setSlipImage("")}
                  className="h-7 text-xs text-red-600 hover:text-red-700"
                >
                  Remove
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-neutral-800 block">
              Bank Transfer Reference # (Optional)
            </label>
            <Input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. TXN-9845123 (from WhatsApp slip)"
              className="h-9 text-sm"
            />
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange?.(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isSubmitting
                ? "Saving..."
                : confirmOnSave
                ? "Save WhatsApp Slip & Confirm Booking"
                : "Save Guest Bank Slip"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
