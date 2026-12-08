import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Building2, CheckCircle2, Copy, Upload } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";

export default function PartnerPayoutProofDialog({
  open,
  onOpenChange,
  title,
  description,
  hotelName,
  netAmountFormatted,
  bankDetails,
  defaultReference = "",
  existingProofImage = "",
  existingNote = "",
  isSubmitting = false,
  onSubmit,
}) {
  const [reference, setReference] = useState(defaultReference);
  const [proofImage, setProofImage] = useState(existingProofImage);
  const [note, setNote] = useState(existingNote);

  useEffect(() => {
    if (open) {
      setReference(defaultReference || "");
      setProofImage(existingProofImage || "");
      setNote(existingNote || "");
    }
  }, [open, defaultReference, existingProofImage, existingNote]);

  const copyValue = (label, value) => {
    if (!value) return;
    navigator.clipboard?.writeText(String(value)).catch(() => {});
    toast.success(`${label} copied`);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setProofImage(compressed);
      toast.success("Partner payout proof slip attached");
    } catch {
      toast.error("Could not process payout proof image");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reference.trim()) {
      toast.error("Please enter the bank transfer reference number.");
      return;
    }
    if (!proofImage) {
      toast.error(
        "Payout proof slip image is required so the hotel partner can verify the payment."
      );
      return;
    }
    await onSubmit?.({
      payoutReference: reference.trim(),
      payoutProofImage: proofImage,
      payoutProofNote: note.trim(),
    });
  };

  const pb = bankDetails || {};

  return (
    <Dialog open={open} onOpenChange={(v) => !isSubmitting && onOpenChange?.(v)}>
      <DialogContent className="max-w-lg rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{title || "Confirm Payment to Hotel Partner"}</span>
          </DialogTitle>
          {description && (
            <DialogDescription className="text-xs leading-relaxed">
              {description}
            </DialogDescription>
          )}
        </DialogHeader>

        {/* Partner Receiving Bank Details */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 text-xs space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-emerald-950 flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-emerald-700" />
              {hotelName || "Hotel Partner"} — Receiving Bank Account
            </span>
            {netAmountFormatted && (
              <span className="font-bold text-emerald-800 bg-white border border-emerald-200 px-2 py-0.5 rounded-md tabular-nums">
                Net: {netAmountFormatted}
              </span>
            )}
          </div>
          {pb.accountNumber ? (
            <div className="grid sm:grid-cols-2 gap-1.5 bg-white rounded-lg p-2.5 border border-emerald-200/80 text-[11px]">
              {pb.bankName && (
                <p>
                  <strong>Bank:</strong> {pb.bankName}
                </p>
              )}
              {pb.branchName && (
                <p>
                  <strong>Branch:</strong> {pb.branchName}
                </p>
              )}
              {pb.accountName && (
                <p>
                  <strong>Account Holder:</strong> {pb.accountName}
                </p>
              )}
              <p className="flex items-center gap-1.5">
                <span>
                  <strong>Account No:</strong>{" "}
                  <span className="font-mono font-bold">{pb.accountNumber}</span>
                </span>
                <button
                  type="button"
                  onClick={() => copyValue("Account Number", pb.accountNumber)}
                  className="text-emerald-700 hover:underline font-semibold inline-flex items-center gap-0.5"
                >
                  <Copy className="h-2.5 w-2.5" />
                  Copy
                </button>
              </p>
              {pb.swiftCode && (
                <p>
                  <strong>SWIFT:</strong>{" "}
                  <span className="font-mono">{pb.swiftCode}</span>
                </p>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
              Partner has not saved bank details yet. Verify account details with
              the partner before transferring.
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-neutral-800 block">
              Bank Transfer Reference # *
            </label>
            <Input
              required
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. PAYOUT-SLX-2612-1234"
              className="h-9 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-neutral-800 block">
              Partner Payout Proof Slip Image * (Required)
            </label>
            <label className="flex items-center justify-center gap-2 h-10 px-3 rounded-lg border border-dashed border-emerald-400 bg-emerald-50/40 text-xs font-medium text-neutral-800 hover:bg-emerald-50 cursor-pointer">
              <Upload className="h-4 w-4 text-emerald-700" />
              <span>
                {proofImage
                  ? "Payout Proof Attached ✓ (Click to Replace)"
                  : "Upload Bank Transfer Slip for Hotel Partner *"}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            {proofImage && (
              <div className="flex items-center gap-3 p-2 rounded-lg border bg-neutral-50">
                <img
                  src={proofImage}
                  alt="Partner payout proof preview"
                  className="h-16 w-24 object-cover rounded border"
                />
                <div className="text-xs text-neutral-600 flex-1">
                  <p className="font-semibold text-neutral-900">
                    Proof slip ready
                  </p>
                  <p>
                    The hotel partner will be emailed and can view this slip in
                    their dashboard.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setProofImage("")}
                  className="h-7 text-xs text-red-600 hover:text-red-700"
                >
                  Remove
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-neutral-800 block">
              Note to Hotel Partner (Optional)
            </label>
            <Textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Sent via CEFTS instant transfer to your Commercial Bank account."
              className="text-xs"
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
                ? "Confirming Payout..."
                : "Confirm Payout & Notify Partner"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
