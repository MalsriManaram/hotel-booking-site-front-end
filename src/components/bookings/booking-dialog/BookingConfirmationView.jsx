import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  Mail,
  MessageCircle,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useSubmitPaymentProofMutation } from "@/lib/api";
import { compressImageFile } from "@/lib/imageUtils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function BookingConfirmationView({
  hotel,
  confirmedOrder,
  formatPrice,
  onViewBookings,
}) {
  const [submitProof, { isLoading: isUploading }] =
    useSubmitPaymentProofMutation();
  const [paymentRef, setPaymentRef] = useState("");
  const [slipPreview, setSlipPreview] = useState("");
  const [proofSubmitted, setProofSubmitted] = useState(false);

  const booking = confirmedOrder.booking || {};
  const bank = confirmedOrder.bankDetails || {};
  const holdHours = confirmedOrder.paymentHoldHours || 12;
  const freeCancelDays = confirmedOrder.freeCancellationDays ?? 7;
  const adminEmail = confirmedOrder.adminSupportEmail || "support@staylux.com";
  const bookingRef = booking.bookingRef || booking._id;
  const expiresAt = booking.paymentExpiresAt
    ? new Date(booking.paymentExpiresAt).toLocaleString()
    : `within ${holdHours} hours`;

  const copyValue = (label, value) => {
    if (!value) return;
    navigator.clipboard?.writeText(String(value)).catch(() => {});
    toast.success(`${label} copied!`);
  };

  const handleSlipFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setSlipPreview(compressed);
      toast.success("Bank slip attached");
    } catch {
      toast.error("Could not process slip image");
    }
  };

  const handleSubmitProof = async (e) => {
    e.preventDefault();
    if (!paymentRef.trim() && !slipPreview) {
      toast.error("Enter your bank transfer reference or attach your slip image");
      return;
    }
    try {
      await submitProof({
        id: booking._id,
        paymentReference: paymentRef.trim(),
        paymentProofImage: slipPreview,
      }).unwrap();
      setProofSubmitted(true);
      toast.success(
        "Payment proof sent! StayLux Admin will verify and email your confirmation."
      );
    } catch (err) {
      toast.error(err?.data?.message || "Failed to submit payment proof");
    }
  };

  const mailtoSubject = encodeURIComponent(
    `Bank Transfer Payment Proof — ${bookingRef}`
  );
  const mailtoBody = encodeURIComponent(
    `Hello StayLux Admin,\n\nI have completed the bank transfer for booking ${bookingRef}.\nProperty: ${
      hotel?.name || ""
    }\nAmount: $${confirmedOrder.totalPrice} USD\nTransfer Reference: ${
      paymentRef || "(attach receipt)"
    }\n\nPlease confirm my reservation once verified.`
  );

  return (
    <div className="py-3 px-2 space-y-5 max-w-2xl mx-auto">
      <div className="text-center space-y-2">
        <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          {proofSubmitted ? (
            <CheckCircle2 className="h-8 w-8 text-emerald-600" />
          ) : (
            <Building2 className="h-7 w-7" />
          )}
        </div>
        <h3 className="text-2xl font-bold">
          {proofSubmitted
            ? "Payment Proof Submitted — Under Admin Review"
            : "Room Held — Complete Bank Transfer"}
        </h3>
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
          <Badge variant="outline" className="font-mono text-xs px-2.5 py-1">
            Ref: {bookingRef}
          </Badge>
          <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100 gap-1">
            <Clock className="h-3.5 w-3.5" />
            Hold expires: {expiresAt}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground max-w-lg mx-auto">
          Your room is automatically reserved for{" "}
          <strong>{holdHours} hours</strong>. Your official confirmation email
          will be sent once StayLux Admin manually verifies your bank transfer.
        </p>
      </div>

      {/* Reservation Summary */}
      <div className="bg-neutral-50 border rounded-xl p-4 text-sm grid sm:grid-cols-2 gap-2">
        <p>
          <strong>Property:</strong> {hotel?.name}
        </p>
        <p>
          <strong>Room:</strong> {confirmedOrder.roomsCount || 1} ×{" "}
          {confirmedOrder.roomName} ({confirmedOrder.nights} night
          {confirmedOrder.nights > 1 ? "s" : ""})
        </p>
        <p>
          <strong>Amount Payable:</strong>{" "}
          <span className="font-bold text-neutral-950">
            {formatPrice(confirmedOrder.totalPrice)}
          </span>
        </p>
        <p>
          <strong>Cancellation:</strong> Free refund up to {freeCancelDays} days
          before arrival
        </p>
      </div>

      {/* StayLux Bank Transfer Account Details */}
      <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/50 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-bold text-sm text-neutral-950">
            StayLux Official Bank Transfer Details
          </h4>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => copyValue("Booking Reference", bookingRef)}
            className="h-7 text-xs gap-1 bg-white"
          >
            <Copy className="h-3 w-3" />
            Copy Ref ({bookingRef})
          </Button>
        </div>

        {bank.bankName || bank.accountNumber ? (
          <div className="grid sm:grid-cols-2 gap-2 text-xs bg-white rounded-xl p-3.5 border border-amber-200">
            {bank.bankName && (
              <p>
                <strong>Bank:</strong> {bank.bankName}
              </p>
            )}
            {bank.branchName && (
              <p>
                <strong>Branch:</strong> {bank.branchName}
              </p>
            )}
            {bank.accountName && (
              <p>
                <strong>Account Name:</strong> {bank.accountName}
              </p>
            )}
            {bank.accountNumber && (
              <p className="flex items-center gap-1.5">
                <span>
                  <strong>Account No:</strong>{" "}
                  <span className="font-mono font-bold">{bank.accountNumber}</span>
                </span>
                <button
                  type="button"
                  onClick={() => copyValue("Account Number", bank.accountNumber)}
                  className="text-amber-700 hover:underline font-semibold"
                >
                  Copy
                </button>
              </p>
            )}
            {bank.swiftCode && (
              <p>
                <strong>SWIFT / BIC:</strong>{" "}
                <span className="font-mono">{bank.swiftCode}</span>
              </p>
            )}
            <p>
              <strong>Mandatory Remark:</strong>{" "}
              <span className="font-mono font-bold text-amber-800">
                {bookingRef}
              </span>
            </p>
          </div>
        ) : (
          <p className="text-xs text-amber-900 bg-white rounded-xl p-3 border border-amber-200">
            Contact StayLux Admin via WhatsApp or Email below to receive bank
            transfer account details for reference <strong>{bookingRef}</strong>.
          </p>
        )}

        {bank.instructions && (
          <p className="text-xs text-neutral-700 leading-relaxed">
            {bank.instructions}
          </p>
        )}
      </div>

      {/* Submit Proof In-App */}
      {!proofSubmitted && (
        <form
          onSubmit={handleSubmitProof}
          className="rounded-2xl border bg-white p-4 space-y-3"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-neutral-700">
            Option 1: Submit Bank Slip / Transfer Reference Here
          </p>
          <div className="grid sm:grid-cols-2 gap-2.5">
            <Input
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              placeholder="Bank transfer reference / receipt #"
              className="h-9 text-sm"
            />
            <label className="flex items-center justify-center gap-2 h-9 px-3 rounded-md border border-dashed border-neutral-300 text-xs font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer">
              <Upload className="h-3.5 w-3.5 text-amber-600" />
              <span>{slipPreview ? "Slip Attached ✓" : "Attach Bank Slip (Optional)"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleSlipFile}
                className="hidden"
              />
            </label>
          </div>
          <Button
            type="submit"
            disabled={isUploading}
            className="w-full h-9 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold"
          >
            {isUploading
              ? "Submitting Proof..."
              : "Submit Payment Proof to StayLux Admin"}
          </Button>
        </form>
      )}

      {/* Confirm via Admin WhatsApp or Admin Email */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-neutral-500 text-center">
          Or Confirm Your Bank Transfer Directly With StayLux Admin
        </p>
        <div className="flex flex-wrap gap-2.5 justify-center">
          {confirmedOrder.adminWhatsappUrl && (
            <Button
              asChild
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
            >
              <a
                href={confirmedOrder.adminWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="h-4 w-4" />
                Send Receipt via WhatsApp
              </a>
            </Button>
          )}
          <Button asChild variant="outline" className="gap-2">
            <a href={`mailto:${adminEmail}?subject=${mailtoSubject}&body=${mailtoBody}`}>
              <Mail className="h-4 w-4" />
              Send Receipt via Email
            </a>
          </Button>
          <Button variant="secondary" onClick={onViewBookings}>
            View in My Bookings
          </Button>
        </div>
      </div>
    </div>
  );
}
