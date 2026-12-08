import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { useClerk, useUser } from "@clerk/clerk-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileCheck2,
  Headphones,
  KeyRound,
  Landmark,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  Tag,
} from "lucide-react";
import {
  useGetMyPartnerStatusQuery,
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
    title: "Seamless Bank-Transfer Reservations",
    description:
      "Every booking is processed and verified through StayLux's official bank transfer desk before confirmation, ensuring dependable occupancy for your property.",
  },
  {
    icon: Headphones,
    accent: "bg-emerald-100 text-emerald-700",
    title: "Dedicated StayLux Concierge Coordination",
    description:
      "Our 24/7 hospitality desk coordinates guest confirmations, payment receipts, and pre-arrival assistance so your front desk can focus on welcoming guests.",
  },
  {
    icon: CalendarClock,
    accent: "bg-blue-100 text-blue-700",
    title: "Automatic & Manual Room Availability",
    description:
      "Room inventory updates automatically as reservations are placed or adjusted, with effortless manual date controls for walk-ins and seasonal blocks.",
  },
  {
    icon: FileCheck2,
    accent: "bg-purple-100 text-purple-700",
    title: "Transparent Net Payouts & Statements",
    description:
      "View your exact net payout after platform commission, scheduled settlement dates, and printable statements in one clear financial dashboard.",
  },
  {
    icon: Tag,
    accent: "bg-rose-100 text-rose-700",
    title: "Curated Hotel Offers & Promotions",
    description:
      "Create tailored promo codes exclusively for your suites and rooms to highlight seasonal escapes alongside StayLux editorial collections.",
  },
  {
    icon: ShieldCheck,
    accent: "bg-neutral-100 text-neutral-800",
    title: "Balanced Policies for Guests & Hotels",
    description:
      "Clear pre-arrival cancellation windows, instant reservation updates, and flexible listing management designed around five-star hospitality standards.",
  },
];

const ONBOARDING_STEPS = [
  {
    num: "01",
    title: "Register or Receive Admin Invite",
    desc: "Sign up with Google, Facebook, or Email and submit the Partner Acceptance Form — or log in with the One-Time Password emailed by StayLux Admin.",
  },
  {
    num: "02",
    title: "Admin Review & Welcome Email",
    desc: "StayLux Admin reviews your acceptance form, activates your Hotel Partner account, and sends your welcome email.",
  },
  {
    num: "03",
    title: "Update Bank Details & Submit Hotel",
    desc: "Add your Payout Bank Account in Profile & Bank Details and submit your property details for Admin verification.",
  },
  {
    num: "04",
    title: "Live Rooms & Scheduled Payouts",
    desc: "Update room availability instantly anytime without waiting for approval, and receive verified net payouts.",
  },
];

const BecomePartnerPage = () => {
  const { user, isSignedIn, isLoaded } = useUser();
  const { signOut } = useClerk();
  const location = useLocation();
  const { data: policyData } = useGetPublicBankDetailsQuery();
  const { data: siteContent } = useGetSiteContentQuery();
  const { data: partnerStatus } = useGetMyPartnerStatusQuery(undefined, {
    skip: !isLoaded || !isSignedIn,
  });
  const contact = mergeContactContent(siteContent?.contact);

  const [submitApplication, { isLoading: isSubmitting }] =
    useSubmitPartnerApplicationMutation();
  const [submitError, setSubmitError] = useState("");
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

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
  const isPartner = isLoaded && isSignedIn && (role === "hotel_partner" || role === "hotel");
  const isAdmin = isLoaded && isSignedIn && role === "admin";
  const isLockedTraveler =
    isLoaded &&
    isSignedIn &&
    !isPartner &&
    !isAdmin &&
    (role === "user" || user?.unsafeMetadata?.intendedRole === "user");
  const isPendingPartner =
    isLoaded && isSignedIn && !isPartner && !isAdmin && !isLockedTraveler;

  const activeApplication = submittedRecord || partnerStatus?.application || null;
  const isPendingReview =
    isPendingPartner && activeApplication?.status === "pending";
  const isPreviouslyRejected =
    isPendingPartner &&
    !submittedRecord &&
    activeApplication?.status === "rejected";

  useEffect(() => {
    if (!isLoaded || !user) return;
    const defaultName =
      user.fullName ||
      [user.firstName, user.lastName].filter(Boolean).join(" ") ||
      "";
    const defaultEmail = user.primaryEmailAddress?.emailAddress || "";
    setFormState((prev) => ({
      ...prev,
      applicantName: prev.applicantName || defaultName,
      contactEmail: prev.contactEmail || defaultEmail,
    }));
  }, [isLoaded, user]);

  useEffect(() => {
    if (location.hash === "#partner-portal-section") {
      const el = document.getElementById("partner-portal-section");
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      }
    }
  }, [location.hash]);

  const holdHours = policyData?.paymentHoldHours ?? 12;
  const cancelDays = policyData?.freeCancellationDays ?? 7;

  const scrollToAccess = () => {
    const el = document.getElementById("partner-portal-section");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    if (isPendingPartner && !acceptedTerms) {
      const msg =
        "Please tick the Partner Acceptance Agreement checkbox before submitting.";
      setSubmitError(msg);
      toast.error(msg);
      return;
    }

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
      acceptedTerms: isPendingPartner ? acceptedTerms : true,
    };

    try {
      const res = await submitApplication(payload).unwrap();
      setSubmittedRecord(
        res?.application || { ...payload, status: "pending" }
      );
      toast.success(
        isPendingPartner
          ? "Partner Acceptance Form submitted! StayLux Admin will review and email you once approved."
          : "Property partnership inquiry submitted! Our team will review your details shortly."
      );
    } catch (err) {
      const msg =
        err?.data?.message ||
        (err?.status === "FETCH_ERROR"
          ? "Could not reach the StayLux server. Please try again in a moment."
          : "Failed to submit partnership form.");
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

        <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 py-16 md:py-24">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-7 space-y-5"
            >
              <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-amber-300 font-semibold px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-400/30">
                <Building2 className="h-3.5 w-3.5" /> StayLux Hospitality
                Collection
              </span>
              <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold leading-[1.06]">
                Partner With{" "}
                <span className="text-amber-400">StayLux</span>
              </h1>
              <p className="text-neutral-300 max-w-2xl text-base md:text-lg leading-relaxed">
                Join a curated network of boutique retreats and five-star
                properties. Manage your rooms and availability effortlessly while
                StayLux&apos;s concierge team handles guest reservations,
                bank-transfer confirmations, and scheduled net payouts.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {isPartner ? (
                  <>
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
                    <Button
                      type="button"
                      size="lg"
                      variant="outline"
                      onClick={scrollToAccess}
                      className="border-amber-400/50 bg-white/5 hover:bg-white/15 text-white hover:text-white font-semibold gap-2 rounded-xl"
                    >
                      Submit Property Inquiry
                    </Button>
                  </>
                ) : isPendingPartner ? (
                  <>
                    <Button
                      type="button"
                      size="lg"
                      onClick={scrollToAccess}
                      className="bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold gap-2 rounded-xl"
                    >
                      {isPendingReview
                        ? "View Application Status"
                        : "Complete Partner Acceptance Form"}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size="lg"
                      variant="outline"
                      onClick={() => signOut({ redirectUrl: "/become-partner" })}
                      className="border-white/25 bg-white/5 hover:bg-white/15 text-white hover:text-white font-semibold gap-2 rounded-xl"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </Button>
                  </>
                ) : isLockedTraveler ? (
                  <>
                    <Button
                      type="button"
                      size="lg"
                      onClick={scrollToAccess}
                      className="bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold gap-2 rounded-xl"
                    >
                      Partner Portal Access
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                    <Button
                      asChild
                      size="lg"
                      variant="outline"
                      className="border-white/25 bg-white/5 hover:bg-white/15 text-white hover:text-white font-semibold rounded-xl"
                    >
                      <Link to="/contact-us">Contact Partnerships Desk</Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      asChild
                      size="lg"
                      className="bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold gap-2 rounded-xl"
                    >
                      <Link to="/partner/sign-up">
                        Register as Hotel Partner
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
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
                  label: "Smart Room Holds",
                  sub: "Automated inventory management",
                },
                {
                  metric: "24/7",
                  label: "Concierge Support",
                  sub: "End-to-end reservation coordination",
                },
                {
                  metric: `${cancelDays}-Day`,
                  label: "Clear Policy Window",
                  sub: "Predictable settlement schedule",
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
            Curated Hospitality Program
          </span>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-neutral-950">
            How StayLux Partners Operate
          </h2>
          <p className="text-sm text-neutral-600">
            Every property in our portfolio receives dedicated onboarding and
            its own StayLux Hotel Partner portal.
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
            Designed Around Effortless Hospitality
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

      {/* Partner Portal Login + Signed-In Partner Inquiry Section */}
      <section
        id="partner-portal-section"
        className="max-w-7xl mx-auto px-4 md:px-8 pt-16"
      >
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Partner Portal Login & Partnerships Contact */}
          <div className="lg:col-span-5 space-y-5">
            <Card className="rounded-3xl bg-neutral-950 text-white border border-amber-500/25 shadow-xl overflow-hidden">
              <CardContent className="p-7 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div>
                    <Badge className="bg-amber-500/20 text-amber-300 border-amber-400/30 text-[10px] uppercase tracking-wider">
                      Hotel Extranet
                    </Badge>
                    <h2 className="font-display text-2xl font-bold mt-0.5">
                      Partner Portal Login
                    </h2>
                  </div>
                </div>

                <p className="text-sm text-neutral-300 leading-relaxed">
                  Have an approved StayLux Hotel Partner account? Sign in here
                  to manage your rooms, availability, offers, payouts, and
                  property inquiries.
                </p>

                {isPartner ? (
                  <Button
                    asChild
                    className="w-full h-11 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold gap-2 rounded-xl"
                  >
                    <Link to="/partner">
                      Open Hotel Partner Portal{" "}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                ) : isPendingPartner ? (
                  <div className="space-y-2.5">
                    <div className="rounded-xl bg-amber-500/15 border border-amber-400/30 p-3 text-xs text-amber-200 leading-relaxed">
                      {isPendingReview
                        ? "Your Partner Acceptance Form is awaiting StayLux Admin approval. Once approved, you'll receive a welcome email to sign in here."
                        : "You're signed in! Complete the Partner Acceptance Form on the right so StayLux Admin can review and activate your Partner Portal."}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => signOut({ redirectUrl: "/become-partner" })}
                      className="w-full h-10 border-white/20 bg-white/5 hover:bg-white/15 text-white hover:text-white font-semibold gap-2 rounded-xl"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </Button>
                  </div>
                ) : isLockedTraveler || isAdmin ? (
                  <Button
                    type="button"
                    onClick={() => signOut({ redirectUrl: "/partner/sign-in" })}
                    className="w-full h-11 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold gap-2 rounded-xl"
                  >
                    <LogOut className="h-4 w-4" />
                    Switch to Partner Login
                  </Button>
                ) : (
                  <div className="space-y-2.5">
                    <Button
                      asChild
                      className="w-full h-11 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold gap-2 rounded-xl"
                    >
                      <Link to="/partner/sign-in">
                        Sign In to Partner Portal
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      className="w-full h-10 border-white/20 bg-white/5 hover:bg-white/15 text-white hover:text-white font-semibold rounded-xl"
                    >
                      <Link to="/partner/sign-up">
                        Create New Partner Account
                      </Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-2xl bg-white border-neutral-200">
              <CardContent className="p-6 space-y-3">
                <h3 className="font-bold text-sm text-neutral-950 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-600" />
                  Interested in Joining StayLux?
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  New hotel partnerships are onboarded personally by our
                  hospitality team to uphold the quality of the StayLux
                  collection. Reach out to our partnerships desk to get started.
                </p>
                {contact?.email && (
                  <div className="pt-2 border-t border-neutral-100 flex items-center gap-2 text-xs text-neutral-600">
                    <Mail className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>
                      Partnerships Desk:{" "}
                      <a
                        href={`mailto:${contact.email}`}
                        className="font-semibold text-neutral-900 hover:underline"
                      >
                        {contact.email}
                      </a>
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Acceptance Form for Pending Partners, Inquiry for Approved Partners */}
          <div className="lg:col-span-7">
            {isPendingPartner ? (
              isPendingReview ? (
                <Card className="rounded-3xl border-amber-200 bg-white shadow-sm">
                  <CardContent className="p-8 md:p-10 space-y-5">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                        <Clock className="h-6 w-6" />
                      </div>
                      <div>
                        <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100">
                          Pending StayLux Admin Review
                        </Badge>
                        <h2 className="font-display text-2xl font-bold text-neutral-950 mt-0.5">
                          Partner Acceptance Form Received
                        </h2>
                      </div>
                    </div>
                    <p className="text-sm text-neutral-600 leading-relaxed">
                      Thank you for submitting the Hotel Partner Acceptance Form
                      for{" "}
                      <strong>
                        {activeApplication?.businessName || "your property"}
                      </strong>
                      . StayLux Admin is reviewing your application.
                    </p>
                    <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 text-xs text-amber-950 space-y-1.5">
                      <p className="font-semibold">What happens next?</p>
                      <ul className="list-disc pl-4 space-y-1 text-amber-900">
                        <li>
                          Once Admin approves your account, you will receive a{" "}
                          <strong>Welcome Email</strong> at{" "}
                          <strong>{activeApplication?.contactEmail}</strong>.
                        </li>
                        <li>
                          Sign in using the same Google, Facebook, or email
                          login to open your dedicated Hotel Partner Portal.
                        </li>
                        <li>
                          Please update your{" "}
                          <strong>Payout Bank Details</strong> in your Partner
                          Profile as soon as possible so StayLux can transfer
                          your net payouts.
                        </li>
                      </ul>
                    </div>
                    <div className="rounded-2xl bg-neutral-50 border p-4 text-xs text-neutral-700 space-y-1">
                      <p>
                        <strong>Property / Business:</strong>{" "}
                        {activeApplication?.businessName}
                      </p>
                      <p>
                        <strong>Location:</strong> {activeApplication?.city}
                        {activeApplication?.country
                          ? `, ${activeApplication.country}`
                          : ""}
                      </p>
                      <p>
                        <strong>Notification Email:</strong>{" "}
                        {activeApplication?.contactEmail}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => window.location.reload()}
                        className="rounded-xl"
                      >
                        Check Approval Status
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => signOut({ redirectUrl: "/become-partner" })}
                        className="gap-1.5 rounded-xl text-neutral-600"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="rounded-3xl bg-white border-neutral-200 shadow-sm">
                  <CardContent className="p-6 md:p-8 space-y-6">
                    <div>
                      <span className="text-xs uppercase tracking-[0.18em] text-amber-600 font-semibold">
                        Step 2 of 2 · Admin Verification Required
                      </span>
                      <h2 className="font-display text-2xl md:text-3xl font-bold text-neutral-950 mt-1">
                        Hotel Partner Acceptance Form
                      </h2>
                      <p className="text-xs text-neutral-600 mt-1 leading-relaxed">
                        Complete and accept the StayLux Partner Onboarding Form
                        below. Once StayLux Admin approves your application,
                        you&apos;ll receive a welcome email inviting you to sign
                        in and add your Payout Bank Details.
                      </p>
                    </div>

                    {isPreviouslyRejected && (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900 flex items-start gap-2.5">
                        <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold">
                            Previous submission was not approved
                          </p>
                          {activeApplication?.rejectionReason && (
                            <p className="mt-0.5 text-red-800">
                              Reason: {activeApplication.rejectionReason}
                            </p>
                          )}
                          <p className="mt-1 text-red-700">
                            Please update your details below and re-submit for
                            review.
                          </p>
                        </div>
                      </div>
                    )}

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
                            Official Hotel Business Email *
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
                            Concierge Coordination WhatsApp *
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
                            Business Phone *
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
                              setFormState((p) => ({
                                ...p,
                                city: e.target.value,
                              }))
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
                              setFormState((p) => ({
                                ...p,
                                notes: e.target.value,
                              }))
                            }
                            placeholder="Star rating, total room count, website URL, or key amenities..."
                          />
                        </div>
                      </div>

                      <label className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 text-xs text-neutral-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={acceptedTerms}
                          onChange={(e) => setAcceptedTerms(e.target.checked)}
                          className="mt-0.5 h-4 w-4 accent-neutral-950 rounded shrink-0"
                        />
                        <span className="leading-relaxed">
                          I accept the{" "}
                          <Link
                            to="/terms"
                            className="underline font-semibold text-neutral-950"
                          >
                            StayLux Partner Terms &amp; Conditions
                          </Link>{" "}
                          and{" "}
                          <Link
                            to="/privacy-policy"
                            className="underline font-semibold text-neutral-950"
                          >
                            Privacy Policy
                          </Link>
                          . I understand that StayLux Admin reviews hotel
                          submissions and hotel detail edits before they go live
                          (while room availability updates apply immediately),
                          and I will update my Payout Bank Details in my Partner
                          Profile after approval to receive payouts.
                        </span>
                      </label>

                      <Button
                        type="submit"
                        disabled={isSubmitting || !acceptedTerms}
                        className="w-full h-11 bg-neutral-950 hover:bg-neutral-800 text-white font-semibold rounded-xl"
                      >
                        {isSubmitting
                          ? "Submitting Acceptance Form..."
                          : "Submit Hotel Partner Acceptance Form"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              )
            ) : isPartner ? (
              submittedRecord ? (
                <Card className="rounded-3xl border-emerald-200 bg-white shadow-sm">
                  <CardContent className="p-8 md:p-10 space-y-5">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="h-6 w-6" />
                      </div>
                      <div>
                        <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                          Inquiry Submitted
                        </Badge>
                        <h2 className="font-display text-2xl font-bold text-neutral-950 mt-0.5">
                          Property Partnership Inquiry Received
                        </h2>
                      </div>
                    </div>
                    <p className="text-sm text-neutral-600 leading-relaxed">
                      Thank you for submitting{" "}
                      <strong>{submittedRecord.businessName}</strong>. Our
                      partnerships team will review your submission and follow
                      up at <strong>{submittedRecord.contactEmail}</strong>.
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
                    <div className="flex flex-wrap gap-3">
                      <Button asChild className="bg-neutral-950 text-white">
                        <Link to="/partner">Open Hotel Partner Portal</Link>
                      </Button>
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
                        Submit Another Inquiry
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="rounded-3xl bg-white border-neutral-200 shadow-sm">
                  <CardContent className="p-6 md:p-8 space-y-6">
                    <div>
                      <span className="text-xs uppercase tracking-[0.18em] text-amber-600 font-semibold">
                        Partner Portal · Property Expansion
                      </span>
                      <h2 className="font-display text-2xl md:text-3xl font-bold text-neutral-950 mt-1">
                        Property Partnership Inquiry
                      </h2>
                      <p className="text-xs text-neutral-600 mt-1">
                        Submit details for an additional property or hospitality
                        group for review by the StayLux team.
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
                            Official Hotel Business Email *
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
                            Concierge Coordination WhatsApp *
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
                            Business Phone *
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
                              setFormState((p) => ({
                                ...p,
                                city: e.target.value,
                              }))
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
                              setFormState((p) => ({
                                ...p,
                                notes: e.target.value,
                              }))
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
                        and{" "}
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
              )
            ) : isLockedTraveler || isAdmin ? (
              <Card className="rounded-3xl bg-white border-neutral-200 shadow-sm">
                <CardContent className="p-8 md:p-10 space-y-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                      <Building2 className="h-6 w-6" />
                    </div>
                    <div className="space-y-1.5">
                      <Badge className="bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-50">
                        {isAdmin ? "Admin Account" : "Traveler Account Active"}
                      </Badge>
                      <h2 className="font-display text-2xl font-bold text-neutral-950">
                        Dedicated Login for Hotel Partners
                      </h2>
                      <p className="text-sm text-neutral-600 leading-relaxed">
                        You&apos;re currently signed in with your{" "}
                        {isAdmin
                          ? "StayLux Admin account"
                          : "StayLux Traveler account"}
                        . Property management tools and Property Partnership
                        Inquiries are available inside a dedicated Hotel Partner
                        session so your personal bookings and business tools
                        stay cleanly separated.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-1">
                    <Button
                      type="button"
                      onClick={() => signOut({ redirectUrl: "/partner/sign-in" })}
                      className="bg-neutral-950 hover:bg-neutral-800 text-white gap-2 rounded-xl"
                    >
                      <LogOut className="h-4 w-4" />
                      Switch to Partner Sign In
                    </Button>
                    <Button asChild variant="outline" className="rounded-xl">
                      <Link to={isAdmin ? "/admin" : "/account"}>
                        {isAdmin ? "Open Admin Console" : "Return to My Account"}
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="rounded-3xl bg-white border-neutral-200 shadow-sm">
                <CardContent className="p-8 md:p-10 space-y-6">
                  <div className="space-y-2">
                    <span className="text-xs uppercase tracking-[0.18em] text-amber-600 font-semibold">
                      Partner Onboarding &amp; Portal
                    </span>
                    <h2 className="font-display text-2xl md:text-3xl font-bold text-neutral-950">
                      Sign In to Access Property Inquiries &amp; Tools
                    </h2>
                    <p className="text-sm text-neutral-600 leading-relaxed">
                      Sign in with your StayLux Hotel Partner credentials to
                      open your property dashboard, update room availability,
                      and submit new Property Partnership Inquiries.
                    </p>
                  </div>

                  <ul className="space-y-2.5 text-sm text-neutral-700">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-1" />
                      <span>
                        Manage room categories, nightly rates, and live
                        availability calendars
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-1" />
                      <span>
                        Track verified bookings, scheduled net payouts, and
                        printable statements
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-1" />
                      <span>
                        Submit additional properties to expand your StayLux
                        portfolio
                      </span>
                    </li>
                  </ul>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <Button
                      asChild
                      size="lg"
                      className="bg-neutral-950 hover:bg-neutral-800 text-white font-semibold gap-2 rounded-xl"
                    >
                      <Link to="/partner/sign-up">
                        Register Partner Account
                        <ArrowRight className="h-4 w-4 text-amber-400" />
                      </Link>
                    </Button>
                    <Button
                      asChild
                      size="lg"
                      variant="outline"
                      className="gap-2 rounded-xl"
                    >
                      <Link to="/partner/sign-in">
                        <KeyRound className="h-4 w-4" />
                        Sign In to Partner Portal
                      </Link>
                    </Button>
                  </div>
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
