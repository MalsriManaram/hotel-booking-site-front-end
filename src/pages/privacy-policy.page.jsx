import { Link } from "react-router";
import { ShieldCheck, Lock, Trash2, Mail } from "lucide-react";
import { useGetPublicBankDetailsQuery } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function PrivacyPolicyPage() {
  const { data, isLoading } = useGetPublicBankDetailsQuery();
  const supportEmail = data?.adminSupportEmail || null;
  const holdHours = data?.paymentHoldHours ?? null;

  return (
    <main className="min-h-screen pb-16">
      <section className="bg-neutral-950 text-white py-14 px-4 md:px-8 border-b border-amber-500/20">
        <div className="max-w-4xl mx-auto space-y-3">
          <span className="text-xs uppercase tracking-[0.22em] text-amber-400 font-semibold inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" /> Data Protection &amp; Privacy
          </span>
          <h1 className="font-display text-4xl md:text-5xl font-bold">
            StayLux Privacy Policy
          </h1>
          <p className="text-sm text-neutral-300 max-w-2xl">
            How StayLux collects, protects, masks, and deletes personal and
            financial information across guests, hotel partners, and
            administrators.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 md:px-8 pt-10 space-y-6">
        <Card className="rounded-2xl bg-white">
          <CardContent className="p-6 md:p-8 space-y-6 text-sm text-neutral-700 leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-950 flex items-center gap-2">
                <Lock className="h-4 w-4 text-amber-600" /> 1. Information We Collect
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Account Identity:</strong> Managed securely via Clerk
                  (name, email address, avatar, and role metadata).
                </li>
                <li>
                  <strong>Reservation Details:</strong> Guest name, email,
                  WhatsApp/phone number, stay dates, room category, guest count,
                  and special requests.
                </li>
                <li>
                  <strong>Bank Transfer &amp; Refund Details:</strong> Transfer
                  reference numbers, optional bank slip images uploaded for
                  manual verification, and guest refund bank details submitted
                  only when requesting an eligible post-payment refund.
                </li>
                <li>
                  <strong>Hotel Partner Information:</strong> Property details,
                  room inventory, internal admin-only contact details, and
                  partner payout bank account details for net settlement
                  transfers.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-950">
                2. Admin-Mediated Privacy Wall (Zero Direct Contact Sharing)
              </h2>
              <p>
                StayLux operates as an Admin-mediated booking platform to
                protect both guests and partner properties:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Guest Privacy:</strong> Your direct phone number,
                  email address, bank slip images, and refund bank details are{" "}
                  <strong>strictly masked on our servers</strong> and are never
                  shared with Hotel Partners. Partners receive only your name,
                  stay dates, room category, guest count, special requests, and
                  net payout summary needed to prepare your room.
                </li>
                <li>
                  <strong>Partner Privacy:</strong> Hotel internal contact
                  numbers, email addresses, and partner payout bank accounts are
                  never exposed on public hotel pages or APIs. All guest
                  inquiries, payment confirmations, and cancellation requests
                  are managed exclusively through StayLux Admin.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-950">
                3. Bank Slip &amp; Payment Verification Retention
              </h2>
              <p>
                Bank transfer proofs submitted within the{" "}
                {holdHours != null ? `${holdHours}-hour` : "designated"} hold
                window are accessible solely to authorized StayLux
                Administrators to verify your deposit. StayLux never stores
                credit or debit card numbers.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-950">
                4. AI Concierge &amp; Smart Search Privacy
              </h2>
              <p>
                Search queries and Concierge messages are processed with minimal
                data exposure—no personal account credentials, phone numbers, or
                bank details are ever sent to AI models.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-950 flex items-center gap-2">
                <Trash2 className="h-4 w-4 text-red-600" /> 5. Your Right to
                Delete Your Profile
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Guests:</strong> You may permanently delete your
                  profile anytime from{" "}
                  <Link
                    to="/account"
                    className="underline font-semibold text-neutral-950"
                  >
                    My Account → Privacy &amp; Profile
                  </Link>{" "}
                  once you have no active upcoming confirmed stays or pending
                  bank refunds. Deleting your account cancels unpaid holds,
                  deletes your wishlist, permanently removes your Clerk login,
                  and anonymizes personal contact data in historical accounting
                  records.
                </li>
                <li>
                  <strong>Hotel Partners:</strong> You may close your Partner
                  profile or permanently delete your entire account from{" "}
                  <Link
                    to="/partner"
                    className="underline font-semibold text-neutral-950"
                  >
                    Hotel Partner Portal → Account &amp; Offboarding
                  </Link>{" "}
                  once all upcoming confirmed stays are completed and all owed
                  net payouts are settled. All property payout bank details are
                  erased upon closure.
                </li>
              </ul>
            </section>

            <section className="space-y-2 pt-2 border-t">
              <h2 className="text-lg font-bold text-neutral-950 flex items-center gap-2">
                <Mail className="h-4 w-4 text-amber-600" /> 6. Privacy Contact
              </h2>
              <p>
                For privacy questions, data access requests, or manual account
                assistance,{" "}
                {isLoading ? (
                  <Skeleton className="inline-block h-4 w-40 align-middle" />
                ) : supportEmail ? (
                  <>
                    contact StayLux Admin at{" "}
                    <a
                      href={`mailto:${supportEmail}`}
                      className="underline font-semibold text-neutral-950"
                    >
                      {supportEmail}
                    </a>{" "}
                    or{" "}
                  </>
                ) : null}
                review our{" "}
                <Link
                  to="/terms"
                  className="underline font-semibold text-neutral-950"
                >
                  Terms &amp; Conditions
                </Link>
                .
              </p>
            </section>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
