import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useUser } from "@clerk/clerk-react";
import { toast } from "sonner";
import {
  Building2,
  CheckCircle2,
  Clock,
  Landmark,
  ShieldCheck,
  Sparkles,
  Tag,
  XCircle,
} from "lucide-react";
import {
  useGetMyPartnerStatusQuery,
  useSubmitPartnerApplicationMutation,
} from "@/lib/api";
import { FormCardSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

const BecomePartnerPage = () => {
  const { user, isSignedIn, isLoaded } = useUser();
  const { data: partnerStatus, isLoading } = useGetMyPartnerStatusQuery(
    undefined,
    { skip: !isLoaded || !isSignedIn }
  );
  const [submitApplication, { isLoading: isSubmitting }] =
    useSubmitPartnerApplicationMutation();
  const [submitError, setSubmitError] = useState("");

  const [formState, setFormState] = useState({
    applicantName: "",
    applicantEmail: "",
    businessName: "",
    contactEmail: "",
    contactPhone: "",
    whatsappNumber: "",
    city: "",
    country: "",
    propertyCount: "1",
    notes: "",
  });

  useEffect(() => {
    if (!user) return;
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
    const email =
      user.primaryEmailAddress?.emailAddress ||
      user.emailAddresses?.[0]?.emailAddress ||
      "";
    setFormState((prev) => ({
      ...prev,
      applicantName: prev.applicantName || fullName,
      applicantEmail: prev.applicantEmail || email,
      contactEmail: prev.contactEmail || email,
    }));
  }, [user]);

  const application = partnerStatus?.application;
  const serverRole = partnerStatus?.role;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const resolvedApplicantEmail = (
      formState.applicantEmail ||
      user?.primaryEmailAddress?.emailAddress ||
      user?.emailAddresses?.[0]?.emailAddress ||
      formState.contactEmail ||
      ""
    ).trim();

    const payload = {
      applicantName: formState.applicantName.trim(),
      applicantEmail: resolvedApplicantEmail,
      businessName: formState.businessName.trim(),
      contactEmail: formState.contactEmail.trim(),
      contactPhone: formState.contactPhone.trim(),
      whatsappNumber: formState.whatsappNumber.trim(),
      city: formState.city.trim(),
      country: formState.country.trim(),
      propertyCount: Number(formState.propertyCount) || 1,
      notes: formState.notes.trim(),
    };

    try {
      await submitApplication(payload).unwrap();
      toast.success(
        "Partner application submitted! Our admin team will review it shortly."
      );
    } catch (err) {
      const status = err?.status;
      let msg =
        err?.data?.message ||
        (status === 401
          ? "Session expired or unauthorized. Please sign out and sign in again."
          : status === 404
          ? "Partner onboarding API endpoint was not found on the server. Please ensure the latest backend is deployed."
          : status === "FETCH_ERROR"
          ? "Could not reach the StayLux backend server. Please check your internet connection or try again in a moment."
          : "Failed to submit partner application");
      setSubmitError(msg);
      toast.error(msg);
    }
  };

  return (
    <main className="min-h-screen pb-16">
      <section className="bg-neutral-950 text-white py-14 px-4 md:px-8 border-b border-amber-500/20">
        <div className="max-w-6xl mx-auto space-y-4">
          <span className="text-xs uppercase tracking-[0.22em] text-amber-400 font-semibold inline-flex items-center gap-2">
            <Building2 className="h-4 w-4" /> StayLux Hotel Partner Program
          </span>
          <h1 className="font-display text-4xl md:text-5xl font-bold">
            List Your Property on StayLux
          </h1>
          <p className="text-neutral-300 max-w-2xl text-sm md:text-base leading-relaxed">
            Get your own Hotel Partner Control Center to manage property
            details, room categories, and automatic + manual room availability
            while StayLux Admin handles guest bank transfers, verifications, and
            scheduled net payouts straight to your hotel bank account.
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 md:px-8 pt-10 grid lg:grid-cols-5 gap-8 items-start">
        {/* Left Benefits Column */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="rounded-2xl">
            <CardContent className="p-6 space-y-4">
              <h2 className="font-bold text-lg">How StayLux Works for Hotels</h2>
              <div className="space-y-3 text-sm text-neutral-700">
                <div className="flex gap-3">
                  <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-neutral-900">
                      Admin-Mediated Bank Transfers &amp; Privacy
                    </p>
                    <p className="text-xs text-muted-foreground">
                      StayLux collects &amp; verifies guest bank transfers and
                      handles guest support—your internal contact details are
                      never exposed publicly.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Sparkles className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-neutral-900">
                      Automatic + Manual Room Inventory
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Rooms hold automatically for 12 hours on booking, release
                      on expiry or cancellation, and can be blocked manually for
                      walk-ins.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Tag className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-neutral-900">
                      Hotel-Specific Offers &amp; Promos
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Run your own seasonal promo codes on top of StayLux
                      platform campaigns.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Landmark className="h-5 w-5 text-purple-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-neutral-900">
                      Tracked Net Payouts with SLA Protection
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Zero listing fees. See your exact Net Payout (after
                      commission), due dates, 1-click overdue reminders, and
                      printable settlement statements.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Application / Status Column */}
        <div className="lg:col-span-3">
          {!isLoaded ? (
            <FormCardSkeleton fields={5} />
          ) : !isSignedIn ? (
            <Card className="rounded-2xl">
              <CardContent className="p-8 text-center space-y-4">
                <Building2 className="h-10 w-10 text-amber-600 mx-auto" />
                <h2 className="text-xl font-bold">
                  Sign in to apply as a Hotel Partner
                </h2>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Create a StayLux account or sign in first so we can link your
                  dedicated Hotel Partner Panel directly to your account.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Button asChild>
                    <Link to="/partner/sign-in">Partner Sign In</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/partner/sign-up">Create Partner Account</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : isLoading ? (
            <FormCardSkeleton fields={5} />
          ) : serverRole === "hotel_partner" ||
            application?.status === "approved" ? (
            <Card className="rounded-2xl border-emerald-200 bg-emerald-50/50">
              <CardContent className="p-8 space-y-4 text-center">
                <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
                <h2 className="text-2xl font-bold text-emerald-950">
                  Your Hotel Partner Account is Approved!
                </h2>
                <p className="text-sm text-emerald-900 max-w-md mx-auto">
                  You can now manage your properties, room availability,
                  bookings, and offers in your Hotel Partner Portal. If the
                  button below redirects back here, please refresh the page or
                  sign out and sign back in to sync your updated role.
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <Button
                    asChild
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <Link to="/partner">Open Hotel Partner Portal</Link>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => window.location.reload()}
                  >
                    Refresh Session
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : application?.status === "pending" ? (
            <Card className="rounded-2xl border-amber-200 bg-amber-50/50">
              <CardContent className="p-8 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-amber-800">
                    <Clock className="h-6 w-6" />
                    <h2 className="text-xl font-bold">
                      Application Under Admin Review
                    </h2>
                  </div>
                  <Badge className="bg-amber-500 text-neutral-950">
                    Pending Review
                  </Badge>
                </div>
                <p className="text-sm text-neutral-700">
                  Thank you for applying for{" "}
                  <strong>{application.businessName}</strong>. Our admin team is
                  verifying your business details and will activate your Hotel
                  Partner Panel shortly.
                </p>
                <div className="bg-white rounded-xl p-4 border text-xs space-y-1 text-neutral-600">
                  <p>
                    <strong>Hotel / Group:</strong> {application.businessName}
                  </p>
                  <p>
                    <strong>Location:</strong> {application.city}
                    {application.country ? `, ${application.country}` : ""}
                  </p>
                  <p>
                    <strong>WhatsApp Desk:</strong> {application.whatsappNumber}
                  </p>
                  <p>
                    <strong>Submitted:</strong>{" "}
                    {new Date(application.createdAt).toLocaleString()}
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="rounded-2xl">
              <CardContent className="p-6 md:p-8 space-y-5">
                {application?.status === "rejected" && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 flex gap-3">
                    <XCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">
                        Previous application was not approved
                      </p>
                      {application.rejectionReason && (
                        <p className="text-xs mt-1">
                          Reason: {application.rejectionReason}
                        </p>
                      )}
                      <p className="text-xs mt-1">
                        You may update your details and submit a new request
                        below.
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <h2 className="text-xl font-bold">
                    Partner Application Form
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Once approved by StayLux Admin, your account automatically
                    unlocks the dedicated Hotel Partner Panel.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {submitError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 font-medium">
                      {submitError}
                    </div>
                  )}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold">
                        Your Full Name *
                      </label>
                      <Input
                        required
                        value={formState.applicantName}
                        onChange={(e) =>
                          setFormState((p) => ({
                            ...p,
                            applicantName: e.target.value,
                          }))
                        }
                        placeholder="e.g. Nimal Perera"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold">
                        Hotel / Property Group Name *
                      </label>
                      <Input
                        required
                        value={formState.businessName}
                        onChange={(e) =>
                          setFormState((p) => ({
                            ...p,
                            businessName: e.target.value,
                          }))
                        }
                        placeholder="e.g. Ocean Breeze Resort"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold">
                        Internal Hotel Admin Email (Alerts Only) *
                      </label>
                      <Input
                        required
                        type="email"
                        value={formState.contactEmail}
                        onChange={(e) =>
                          setFormState((p) => ({
                            ...p,
                            contactEmail: e.target.value,
                          }))
                        }
                        placeholder="reservations@hotel.com"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold">
                        Internal WhatsApp (StayLux Admin Only) *
                      </label>
                      <Input
                        required
                        value={formState.whatsappNumber}
                        onChange={(e) =>
                          setFormState((p) => ({
                            ...p,
                            whatsappNumber: e.target.value,
                          }))
                        }
                        placeholder="e.g. +94771234567"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-semibold">
                        Contact Phone *
                      </label>
                      <Input
                        required
                        value={formState.contactPhone}
                        onChange={(e) =>
                          setFormState((p) => ({
                            ...p,
                            contactPhone: e.target.value,
                          }))
                        }
                        placeholder="+94112345678"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold">City *</label>
                      <Input
                        required
                        value={formState.city}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, city: e.target.value }))
                        }
                        placeholder="e.g. Galle"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold">Country</label>
                      <Input
                        value={formState.country}
                        onChange={(e) =>
                          setFormState((p) => ({
                            ...p,
                            country: e.target.value,
                          }))
                        }
                        placeholder="e.g. Sri Lanka"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-semibold">
                        Number of Properties
                      </label>
                      <Input
                        type="number"
                        min={1}
                        max={200}
                        value={formState.propertyCount}
                        onChange={(e) =>
                          setFormState((p) => ({
                            ...p,
                            propertyCount: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold">
                        Notes for Admin Review (Optional)
                      </label>
                      <Textarea
                        rows={2}
                        value={formState.notes}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, notes: e.target.value }))
                        }
                        placeholder="Tell us about your hotel, star rating, or website link..."
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-muted-foreground">
                    By applying, you agree to StayLux&apos;s{" "}
                    <Link
                      to="/terms"
                      className="underline font-medium text-neutral-900"
                    >
                      Terms &amp; Conditions
                    </Link>{" "}
                    (including our 7-day guest cancellation policy, net payout
                    SLA, and offboarding rules) and{" "}
                    <Link
                      to="/privacy-policy"
                      className="underline font-medium text-neutral-900"
                    >
                      Privacy Policy
                    </Link>
                    . Your contact numbers are used strictly for StayLux Admin
                    coordination and never shown to guests.
                  </p>

                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-11 bg-neutral-950 hover:bg-neutral-800 text-white font-semibold"
                  >
                    {isSubmitting
                      ? "Submitting Application..."
                      : "Submit Hotel Partner Application"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </main>
  );
};

export default BecomePartnerPage;
