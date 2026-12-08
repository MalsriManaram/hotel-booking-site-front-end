import { Link } from "react-router";
import { Building2, Clock, FileText, RefreshCw, Scale } from "lucide-react";
import { useGetPublicBankDetailsQuery } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function TermsPage() {
  const { data, isLoading } = useGetPublicBankDetailsQuery();
  const holdHours = data?.paymentHoldHours ?? null;
  const freeCancelDays = data?.freeCancellationDays ?? null;
  const payoutGraceDays = data?.payoutGraceDays ?? null;
  const payoutRuleText =
    data?.payoutReleaseRule === "after_checkin"
      ? "1 day after guest check-in"
      : data?.payoutReleaseRule === "within_24h"
      ? `every ${data?.payoutCycleHours ?? 24} hours after guest payment verification`
      : freeCancelDays != null
      ? `${Math.max(0, freeCancelDays - 1)} days before arrival (immediately after the guest's ${freeCancelDays}-day free cancellation window closes)`
      : "per StayLux payout schedule";
  const supportEmail = data?.adminSupportEmail || null;

  if (isLoading) {
    return (
      <main className="min-h-screen pb-16">
        <section className="bg-neutral-950 text-white py-14 px-4 md:px-8 border-b border-amber-500/20">
          <div className="max-w-4xl mx-auto space-y-3">
            <Skeleton className="h-4 w-48 bg-neutral-800" />
            <Skeleton className="h-10 w-80 bg-neutral-800" />
            <Skeleton className="h-4 w-full max-w-xl bg-neutral-800" />
          </div>
        </section>
        <div className="max-w-4xl mx-auto px-4 md:px-8 pt-10 space-y-4">
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen pb-16">
      <section className="bg-neutral-950 text-white py-14 px-4 md:px-8 border-b border-amber-500/20">
        <div className="max-w-4xl mx-auto space-y-3">
          <span className="text-xs uppercase tracking-[0.22em] text-amber-400 font-semibold inline-flex items-center gap-2">
            <Scale className="h-4 w-4" /> Platform Policies &amp; Agreements
          </span>
          <h1 className="font-display text-4xl md:text-5xl font-bold">
            Terms &amp; Conditions
          </h1>
          <p className="text-sm text-neutral-300 max-w-2xl">
            Governing bank-transfer reservations, manual Admin confirmations,
            7-day cancellation refunds, hotel partner net payout schedules, and
            account closure rules on StayLux.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 md:px-8 pt-10 space-y-6">
        <Card className="rounded-2xl bg-white">
          <CardContent className="p-6 md:p-8 space-y-6 text-sm text-neutral-700 leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-950 flex items-center gap-2">
                <FileText className="h-4 w-4 text-amber-600" /> 1. Admin-Mediated
                Booking Process
              </h2>
              <p>
                StayLux acts as the sole intermediary and Merchant-of-Record for
                all reservations placed on the platform. Guests do not contact
                or pay hotel partners directly; StayLux Admin manages payment
                verification, booking confirmations, modifications, and refunds
                on behalf of guests.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-950 flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-600" /> 2. Bank Transfer
                Payment &amp; {holdHours}-Hour Hold Window
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Bank Transfer Only:</strong> Bank transfer to
                  StayLux&apos;s official account is the sole accepted payment
                  method. Pay-at-property is not supported.
                </li>
                <li>
                  <strong>Automatic Room Hold ({holdHours} Hours):</strong>{" "}
                  Submitting a reservation immediately deducts the selected room
                  quantity from live inventory and holds it for{" "}
                  <strong>{holdHours} hours</strong> (or until check-in if
                  sooner).
                </li>
                <li>
                  <strong>Automatic Cancellation &amp; Slip Resubmission:</strong>{" "}
                  If you do not submit valid bank transfer proof (via Option 1:
                  in-app slip upload or StayLux Admin WhatsApp) before the{" "}
                  {holdHours}-hour hold expires, the reservation is canceled
                  automatically and the held rooms are released back to public
                  availability. If an incorrect or unreadable slip is uploaded,
                  you may replace it or resubmit a corrected slip within{" "}
                  {holdHours} hours; otherwise, the booking will be canceled
                  automatically.
                </li>
                <li>
                  <strong>Manual Confirmation &amp; Loyalty Points:</strong>{" "}
                  Your reservation is officially confirmed—and your official
                  confirmation email, voucher, and StayLux loyalty points are
                  issued—<strong>only after StayLux Admin manually verifies</strong>{" "}
                  your bank deposit.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-950 flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-emerald-600" /> 3. Guest
                Cancellation &amp; {freeCancelDays}-Day Refund Policy
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Unpaid Holds:</strong> You may cancel an unpaid
                  reservation hold anytime in <em>My Bookings</em> at no cost;
                  held rooms are released immediately.
                </li>
                <li>
                  <strong>
                    Paid &amp; Confirmed Bookings ({freeCancelDays}+ Days Before
                    Arrival):
                  </strong>{" "}
                  You may cancel directly in <em>My Bookings</em> up to{" "}
                  <strong>{freeCancelDays} days before your check-in date</strong>{" "}
                  for a <strong>100% full bank refund</strong>. When canceling,
                  you must supply your refund bank details. StayLux immediately
                  releases the rooms, automatically notifies the hotel partner
                  of the cancellation, reverses credited loyalty points, and
                  transfers your refund within 3–5 business days.
                </li>
                <li>
                  <strong>
                    Within {freeCancelDays} Days of Arrival (Non-Refundable):
                  </strong>{" "}
                  Paid bookings canceled fewer than {freeCancelDays} days prior
                  to check-in—or guest no-shows—are non-refundable. Contact
                  StayLux Admin for documented emergency exceptions.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-950 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-amber-600" /> 4. Hotel
                Partner Terms, Net Payouts &amp; Overdue Remedies
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Partner Scope:</strong> Hotel Partners manage property
                  descriptions, photos, room categories, pricing, and manual
                  room availability/blocks. Room availability automatically
                  deducts on guest bookings and restores on cancellations or
                  expired holds.
                </li>
                <li>
                  <strong>Net Payout Calculation:</strong> StayLux collects the
                  full booking amount from the guest, retains the agreed
                  platform commission, and remits the{" "}
                  <strong>Net Payout (Gross − Commission)</strong> to the
                  partner&apos;s designated bank account.
                </li>
                <li>
                  <strong>Escrow &amp; Payout Schedule (SLA):</strong> Confirmed
                  payouts are held in escrow during the guest&apos;s refund
                  window and become <strong>Payable</strong> at{" "}
                  <strong>{payoutRuleText}</strong>. StayLux Admin transfers
                  payable net amounts within{" "}
                  <strong>{payoutGraceDays} business days</strong> (displayed as
                  the exact Payout Due Date on every booking).
                </li>
                <li>
                  <strong>If a Payout Is Overdue:</strong> Any unpaid payout
                  past its due date is automatically flagged{" "}
                  <strong>Overdue</strong>. Hotel Partners may: (a) trigger an
                  official timestamped <strong>Overdue Payout Reminder</strong>{" "}
                  to StayLux Admin directly from the Partner Finance tab, (b)
                  immediately pause listings from accepting new bookings until
                  settled, and (c) export/print an itemized StayLux Settlement
                  Statement for accounting or dispute resolution.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-950">
                5. Account &amp; Profile Deletion
              </h2>
              <p>
                Both Guests and Hotel Partners may close or permanently delete
                their profiles via self-service controls provided there are no
                upcoming confirmed reservations, pending guest refunds, or
                unsettled partner payouts. See our{" "}
                <Link
                  to="/privacy-policy"
                  className="underline font-semibold text-neutral-950"
                >
                  Privacy Policy
                </Link>{" "}
                for full anonymization details.
              </p>
            </section>

            {supportEmail && (
              <section className="space-y-2 pt-2 border-t">
                <p className="text-xs text-neutral-500">
                  Questions about these Terms? Contact StayLux Admin at{" "}
                  <a
                    href={`mailto:${supportEmail}`}
                    className="underline text-neutral-800 font-medium"
                  >
                    {supportEmail}
                  </a>
                  .
                </p>
              </section>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
