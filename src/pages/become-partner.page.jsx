import { useState } from "react";
import { Link } from "react-router";
import { useClerk, useUser } from "@clerk/clerk-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  FileCheck2,
  KeyRound,
  Landmark,
  Lock,
  LogOut,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
} from "lucide-react";
import {
  useGetPublicBankDetailsQuery,
  useGetSiteContentQuery,
  useSubmitPartnerApplicationMutation,
} from "@/lib/api";
import { mergeContactContent } from "@/lib/defaultSiteContent";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import coverImage from "/assets/hero/cover_image.jpg";

const PARTNER_PILLARS = [
  {
    icon: Landmark,
    accent: "bg-amber-100 text-amber-700",
    title: "Verified Bank Transfer Bookings Only",
    description:
      "Every reservation is settled via bank transfer to StayLux and manually verified by Admin before confirmation — eliminating fake bookings and card chargebacks.",
  },
  {
    icon: Lock,
    accent: "bg-emerald-100 text-emerald-700",
    title: "Zero Direct Guest Contact (Privacy Shield)",
    description:
      "Your internal phone, email, and WhatsApp stay strictly private. StayLux Admin handles all guest support, receipts, confirmations, and refund communications.",
  },
  {
    icon: CalendarClock,
    accent: "bg-blue-100 text-blue-700",
    title: "Automatic + Manual Room Availability",
    description:
      "Rooms automatically hold for 12 hours when booked, release on expiry or cancellation, and can be blocked manually anytime for walk-ins or maintenance.",
  },
  {
    icon: FileCheck2,
    accent: "bg-purple-100 text-purple-700",
    title: "Tracked Net Payouts & SLA Protection",
    description:
      "See your exact Net Payout (Gross minus website commission), scheduled payout due date, printable settlement statements, and 1-click overdue escalation.",
  },
  {
    icon: Tag,
    accent: "bg-rose-100 text-rose-700",
    title: "Hotel-Specific Offers & Seasonal Promos",
    description:
      "Launch targeted promo codes exclusively for your own rooms and suites to boost off-peak occupancy alongside StayLux editorial campaigns.",
  },
  {
    icon: ShieldCheck,
    accent: "bg-neutral-100 text-neutral-800",
    title: "Fair Cancellation & Clean Offboarding",
    description:
      "Guests may cancel for a refund only up to 7 days before arrival, with automatic email alerts to your desk and full listing control whenever you need a pause.",
  },
];

const ONBOARDING_STEPS = [
  {
    num: "01",
    title: "Submit Business Inquiry",
    desc: "Share your property details and official business contact below — no guest account required.",
  },
  {
    num: "02",
    title: "Admin Verification",
    desc: "StayLux Admin reviews your property, verifies ownership, and approves your partnership.",
  },
  {
    num: "03",
    title: "Dedicated Partner Credentials",
    desc: "Receive your official Partner invitation email to activate your separate Hotel Partner login.",
  },
  {
    num: "04",
    title: "Manage Rooms & Receive Payouts",
    desc: "Log in via this page to manage room inventory, payout bank details, and track net payouts.",
  },
];

const BecomePartnerPage = () => {
  const { user, isSignedIn, isLoaded } = useUser();
  const { signOut } = useClerk();
  const { data: policyData } = useGetPublicBankDetailsQuery();
  const { data: siteContent } = useGetSiteContentQuery();
  const contact = mergeContactContent(siteContent?.contact);

  const [submitApplication, { isLoading: isSubmitting }] =
    useSubmitPartnerApplicationMutation();
  const [submitError, setSubmitError] = useState("");
  const [submittedRecord, setSubmittedRecord] = useState(null);

  const [formState, setFormState] = useState({
    applicantName: "",
    businessName: "",
    contactEmail: "",
    contactPhone: "",
    whatsappNumber: "",
    city: "",
    country: "",
    propertyCount: "1",
    notes: "",
  });

  const role = user?.publicMetadata?.role;
  const isPartner = role === "hotel_partner" || role === "hotel";
  const isAdmin = role === "admin";
  const isNormalGuest = isLoaded && isSignedIn && !isPartner && !isAdmin;

  const holdHours = policyData?.paymentHoldHours ?? 12;
  const cancelDays = policyData?.freeCancellationDays ?? 7;

  const scrollToInquiry = () => {
    const el = document.getElementById("partner-inquiry-section");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const payload = {
      applicantName: formState.applicantName.trim(),
      applicantEmail: formState.contactEmail.trim(),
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
      const res = await submitApplication(payload).unwrap();
      setSubmittedRecord(res?.application || payload);
      toast.success(
        "Property partnership inquiry submitted! StayLux Admin will review and reach out via email."
      );
    } catch (err) {
      const status = err?.status;
      const msg =
        err?.data?.message ||
        (status === 403
          ? "Guest accounts cannot register as Hotel Partners. Please sign out first."
          : status === "FETCH_ERROR"
          ? "Could not reach the StayLux server. Please try again in a moment."
          : "Failed to submit partnership inquiry.");
      setSubmitError(msg);
      toast.error(msg);
    }
  };

  return (
    <main className="min-h-screen pb-20 bg-neutral-50/60">
      {/* Luxury Editorial Hero */}
      <section className="relative overflow-hidden bg-neutral-950 text-white border-b border-amber-500/20">
        <img
          src={coverImage}
          alt="Luxury StayLux Partner Property"
          className="absolute inset-0 w-full h-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-neutral-950 via-neutral-950/90 to-amber-950/40" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 py-16 md:py-24 space-y-10">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-7 space-y-5"
            >
              <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-amber-300 font-semibold px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-400/30">
                <Building2 className="h-3.5 w-3.5" /> StayLux Hotel Partner
                Network
              </span>
              <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold leading-[1.06]">
                Curated Guests.{" "}
                <span className="text-amber-400">Guaranteed Payouts.</span>
              </h1>
              <p className="text-neutral-300 max-w-2xl text-base md:text-lg leading-relaxed">
                Focus exclusively on delivering unforgettable stays and managing
                your room inventory. StayLux Admin collects &amp; verifies guest
                bank transfers, handles all guest communication, and remits your
                tracked Net Payout directly to your hotel bank account.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {isPartner ? (
                  <Button
                    asChild
                    size="lg"
                    className="bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold gap-2 rounded-xl"
                  >
                    <Link to="/partner">
                      Open Hotel Partner Portal
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                ) : (
                  <>
                    {!isNormalGuest && !isAdmin && (
                      <Button
                        type="button"
                        size="lg"
                        onClick={scrollToInquiry}
                        className="bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold gap-2 rounded-xl"
                      >
                        Submit Property Inquiry
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      asChild
                      size="lg"
                      variant="outline"
                      className="border-amber-400/50 bg-white/5 hover:bg-white/15 text-white hover:text-white font-semibold gap-2 rounded-xl"
                    >
                      <Link to="/partner/sign-in">
                        <KeyRound className="h-4 w-4 text-amber-400" />
                        Partner Portal Login
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </motion.div>

            {/* Right Hero Highlight Metrics */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="lg:col-span-5 grid grid-cols-2 gap-3.5"
            >
              {[
                {
                  metric: "0%",
                  label: "Upfront Listing Fees",
                  sub: "Commission only on confirmed stays",
                },
                {
                  metric: `${holdHours}h`,
                  label: "Automatic Room Hold",
                  sub: "Unpaid holds auto-release inventory",
                },
                {
                  metric: "100%",
                  label: "Privacy Isolation",
                  sub: "No direct guest calls or WhatsApp",
                },
                {
                  metric: `${cancelDays}-Day`,
                  label: "Cancellation Cutoff",
                  sub: "Clear escrow-to-payout SLA",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/10 p-5 space-y-1"
                >
                  <p className="font-display text-3xl font-bold text-amber-400">
                    {stat.metric}
                  </p>
                  <p className="text-sm font-semibold text-white">
                    {stat.label}
                  </p>
                  <p className="text-[11px] text-neutral-400 leading-snug">
                    {stat.sub}
                  </p>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* How Onboarding Works */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 pt-14">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-amber-600 font-semibold">
            Invitation &amp; Verification Model
          </span>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-neutral-950">
            How Properties Join StayLux
          </h2>
          <p className="text-sm text-neutral-600">
            To protect platform quality, Hotel Partner accounts are provisioned
            exclusively by StayLux Admin after verifying each property — normal
            guest accounts cannot self-register as partners.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {ONBOARDING_STEPS.map((step) => (
            <Card
              key={step.num}
              className="rounded-2xl bg-white border-neutral-200/80 shadow-xs"
            >
              <CardContent className="p-6 space-y-2.5">
                <span className="inline-block font-mono text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                  STEP {step.num}
                </span>
                <h3 className="font-bold text-base text-neutral-950 pt-1">
                  {step.title}
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {step.desc}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* 6-Card Value Proposition Grid */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 pt-14">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-amber-600 font-semibold">
            Built for Boutique &amp; Five-Star Hotels
          </span>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-neutral-950">
            Everything Your Property Needs in One Extranet
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {PARTNER_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.title}
                className="rounded-2xl bg-white border-neutral-200/80 shadow-xs hover:shadow-md transition-shadow"
              >
                <CardContent className="p-6 space-y-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center ${item.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-base text-neutral-950">
                    {item.title}
                  </h3>
                  <p className="text-sm text-neutral-600 leading-relaxed">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Dedicated Partner Login + Role-Aware Inquiry Section */}
      <section
        id="partner-inquiry-section"
        className="max-w-7xl mx-auto px-4 md:px-8 pt-16"
      >
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Exclusive Partner Portal Login & Support */}
          <div className="lg:col-span-5 space-y-5">
            <Card className="rounded-3xl bg-neutral-950 text-white border border-amber-500/25 shadow-xl overflow-hidden">
              <CardContent className="p-7 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div>
                    <Badge className="bg-amber-500/20 text-amber-300 border-amber-400/30 text-[10px] uppercase tracking-wider">
                      Existing Partners Only
                    </Badge>
                    <h2 className="font-display text-2xl font-bold mt-0.5">
                      Partner Portal Login
                    </h2>
                  </div>
                </div>

                <p className="text-sm text-neutral-300 leading-relaxed">
                  Already approved by StayLux Admin? Access your dedicated Hotel
                  Partner Control Center to manage rooms, block dates, and track
                  scheduled net payouts.
                </p>

                {isPartner ? (
                  <Button
                    asChild
                    className="w-full h-11 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold gap-2 rounded-xl"
                  >
                    <Link to="/partner">
                      Open Partner Portal <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                ) : isNormalGuest || isAdmin ? (
                  <Button
                    type="button"
                    onClick={() => signOut({ redirectUrl: "/partner/sign-in" })}
                    className="w-full h-11 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold gap-2 rounded-xl"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out &amp; Go to Partner Login
                  </Button>
                ) : (
                  <Button
                    asChild
                    className="w-full h-11 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold gap-2 rounded-xl"
                  >
                    <Link to="/partner/sign-in">
                      Sign In to Partner Portal
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                )}

                <p className="text-[11px] text-neutral-400">
                  For security, Partner Login is accessible exclusively from
                  this page and is hidden from public guest menus.
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-2xl bg-white border-neutral-200">
              <CardContent className="p-6 space-y-3">
                <h3 className="font-bold text-sm text-neutral-950 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-600" />
                  Partnership Verification Checklist
                </h3>
                <ul className="space-y-2 text-xs text-neutral-600">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      Registered boutique hotel, resort, villa, or hospitality
                      group
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      Official business email &amp; internal reservations desk
                      contact (kept strictly confidential)
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      Valid business bank account to receive scheduled net
                      payouts after commission
                    </span>
                  </li>
                </ul>
                <div className="pt-3 border-t border-neutral-100 flex items-center gap-2 text-xs text-neutral-600">
                  <Mail className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>
                    Onboarding Desk:{" "}
                    <a
                      href={`mailto:${contact.email}`}
                      className="font-semibold text-neutral-900 hover:underline"
                    >
                      {contact.email}
                    </a>
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Role-Gated Partnership Inquiry Form */}
          <div className="lg:col-span-7">
            {isPartner ? (
              <Card className="rounded-3xl border-emerald-200 bg-emerald-50/70">
                <CardContent className="p-8 md:p-10 text-center space-y-4">
                  <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
                  <h2 className="font-display text-2xl md:text-3xl font-bold text-emerald-950">
                    Your Hotel Partner Account Is Active
                  </h2>
                  <p className="text-sm text-emerald-900 max-w-md mx-auto">
                    You are already signed in as an approved StayLux Hotel
                    Partner. Manage your properties, room availability, and net
                    payouts in your control center.
                  </p>
                  <Button
                    asChild
                    size="lg"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl"
                  >
                    <Link to="/partner">Open Hotel Partner Portal</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : isNormalGuest || isAdmin ? (
              <Card className="rounded-3xl border-amber-200 bg-white shadow-sm">
                <CardContent className="p-8 md:p-10 space-y-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                      <ShieldAlert className="h-6 w-6" />
                    </div>
                    <div className="space-y-1.5">
                      <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100">
                        {isAdmin ? "Admin Session" : "Guest Account Restricted"}
                      </Badge>
                      <h2 className="font-display text-2xl font-bold text-neutral-950">
                        Normal Guest Accounts Cannot Register as Hotel Partners
                      </h2>
                      <p className="text-sm text-neutral-600 leading-relaxed">
                        StayLux keeps guest booking accounts strictly separated
                        from Hotel Partner accounts. Normal users cannot convert
                        or register a guest profile as a hotel partner.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-neutral-50 border border-neutral-200 p-4 text-xs text-neutral-700 space-y-1.5">
                    <p className="font-semibold text-neutral-900">
                      Representing a hotel property?
                    </p>
                    <p>
                      Sign out of your current account first to either submit an
                      official Property Partnership Inquiry using your business
                      email, or sign in with your StayLux-approved Partner
                      account.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-1">
                    <Button
                      type="button"
                      onClick={() => signOut({ redirectUrl: "/become-partner" })}
                      className="bg-neutral-950 hover:bg-neutral-800 text-white gap-2 rounded-xl"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out to Submit Business Inquiry
                    </Button>
                    <Button asChild variant="outline" className="rounded-xl">
                      <Link to={isAdmin ? "/admin" : "/account"}>
                        {isAdmin ? "Go to Admin Console" : "Return to My Account"}
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : submittedRecord ? (
              <Card className="rounded-3xl border-emerald-200 bg-white shadow-sm">
                <CardContent className="p-8 md:p-10 space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <div>
                      <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                        Inquiry Received
                      </Badge>
                      <h2 className="font-display text-2xl font-bold text-neutral-950 mt-0.5">
                        Partnership Inquiry Under Admin Review
                      </h2>
                    </div>
                  </div>
                  <p className="text-sm text-neutral-600 leading-relaxed">
                    Thank you for submitting{" "}
                    <strong>{submittedRecord.businessName}</strong>. StayLux
                    Admin will verify your property details and email your
                    official Partner invitation to{" "}
                    <strong>{submittedRecord.contactEmail}</strong> once
                    approved.
                  </p>
                  <div className="rounded-2xl bg-neutral-50 border p-4 text-xs text-neutral-700 space-y-1">
                    <p>
                      <strong>Property / Group:</strong>{" "}
                      {submittedRecord.businessName}
                    </p>
                    <p>
                      <strong>Location:</strong> {submittedRecord.city}
                      {submittedRecord.country
                        ? `, ${submittedRecord.country}`
                        : ""}
                    </p>
                    <p>
                      <strong>Business Email:</strong>{" "}
                      {submittedRecord.contactEmail}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSubmittedRecord(null);
                      setFormState({
                        applicantName: "",
                        businessName: "",
                        contactEmail: "",
                        contactPhone: "",
                        whatsappNumber: "",
                        city: "",
                        country: "",
                        propertyCount: "1",
                        notes: "",
                      });
                    }}
                  >
                    Submit Another Property Inquiry
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card className="rounded-3xl bg-white border-neutral-200 shadow-sm">
                <CardContent className="p-6 md:p-8 space-y-6">
                  <div>
                    <span className="text-xs uppercase tracking-[0.18em] text-amber-600 font-semibold">
                      For Hotel Owners &amp; General Managers
                    </span>
                    <h2 className="font-display text-2xl md:text-3xl font-bold text-neutral-950 mt-1">
                      Property Partnership Inquiry
                    </h2>
                    <p className="text-xs text-neutral-600 mt-1">
                      Submit your hotel&apos;s official business details below.
                      Once verified by StayLux Admin, you will receive a
                      dedicated Partner Portal invitation.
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
                        <label className="text-xs font-semibold text-neutral-700 mb-1 block">
                          Contact Person Full Name *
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
                        <label className="text-xs font-semibold text-neutral-700 mb-1 block">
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
                        <label className="text-xs font-semibold text-neutral-700 mb-1 block">
                          Official Hotel Business Email (Private) *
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
                        <label className="text-xs font-semibold text-neutral-700 mb-1 block">
                          Internal Admin WhatsApp (Never Shown to Guests) *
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
                        <label className="text-xs font-semibold text-neutral-700 mb-1 block">
                          Internal Front Desk Phone *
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
                        <label className="text-xs font-semibold text-neutral-700 mb-1 block">
                          City *
                        </label>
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
                        <label className="text-xs font-semibold text-neutral-700 mb-1 block">
                          Country
                        </label>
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
                        <label className="text-xs font-semibold text-neutral-700 mb-1 block">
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
                        <label className="text-xs font-semibold text-neutral-700 mb-1 block">
                          Property Overview &amp; Website (Optional)
                        </label>
                        <Textarea
                          rows={2}
                          value={formState.notes}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, notes: e.target.value }))
                          }
                          placeholder="Star rating, total room count, website URL, or key amenities..."
                        />
                      </div>
                    </div>

                    <p className="text-[11px] text-neutral-500 leading-relaxed">
                      By submitting this inquiry, you agree to StayLux&apos;s{" "}
                      <Link
                        to="/terms"
                        className="underline font-medium text-neutral-900"
                      >
                        Terms &amp; Conditions
                      </Link>{" "}
                      (including our {cancelDays}-day guest cancellation policy,
                      net payout SLA, and offboarding rules) and{" "}
                      <Link
                        to="/privacy-policy"
                        className="underline font-medium text-neutral-900"
                      >
                        Privacy Policy
                      </Link>
                      .
                    </p>

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full h-11 bg-neutral-950 hover:bg-neutral-800 text-white font-semibold rounded-xl"
                    >
                      {isSubmitting
                        ? "Submitting Inquiry..."
                        : "Submit Property Partnership Inquiry"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </section>
    </main>
  );
};

export default BecomePartnerPage;
