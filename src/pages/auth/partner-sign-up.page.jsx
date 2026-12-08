import { SignUp, useClerk, useUser } from "@clerk/clerk-react";
import { motion } from "framer-motion";
import { Link, Navigate } from "react-router";
import { Building2, LogOut, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const PartnerSignUpPage = () => {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();

  if (isLoaded && user) {
    const role = user.publicMetadata?.role;
    if (role === "hotel_partner" || role === "hotel") {
      return <Navigate to="/partner" replace />;
    }
    if (role === "admin") {
      return <Navigate to="/admin" replace />;
    }
    if (!role && user.unsafeMetadata?.intendedRole === "hotel_partner") {
      return <Navigate to="/become-partner#partner-portal-section" replace />;
    }

    return (
      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] px-4 py-12 bg-gradient-to-b from-neutral-50 to-white">
        <Card className="max-w-md w-full rounded-3xl border-neutral-200 shadow-lg">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <Sparkles className="h-6 w-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-neutral-950">
              Use a Separate Hotel Partner Account
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed">
              You are currently signed in with your{" "}
              <strong>StayLux Traveler account</strong>. To register a Hotel
              Partner account, sign out first so your personal travel account
              and hotel business account remain cleanly separated.
            </p>
            <div className="flex flex-col gap-2.5 pt-2">
              <Button
                onClick={() => signOut({ redirectUrl: "/partner/sign-up" })}
                className="w-full bg-neutral-950 hover:bg-neutral-800 text-white gap-2"
              >
                <LogOut className="h-4 w-4" />
                Sign Out &amp; Register Partner Account
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link to="/account">Return to My Account</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <motion.main
      initial={{ opacity: 0, y: -24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] px-4 py-12 bg-gradient-to-b from-neutral-950 via-neutral-900 to-neutral-950 text-white"
    >
      <div className="mb-6 text-center space-y-2 max-w-md">
        <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-amber-300 font-semibold border border-amber-400/30 bg-amber-500/10 px-3 py-1 rounded-full">
          <Building2 className="h-3.5 w-3.5" /> StayLux Partner Registration
        </span>
        <h1 className="font-display text-3xl font-bold text-white pt-1">
          Create Hotel Partner Account
        </h1>
        <p className="text-xs text-neutral-300 leading-relaxed">
          Sign up with Google, Facebook, or Email, then complete the Hotel
          Partner Acceptance Form. Once StayLux Admin approves your application,
          you&apos;ll receive a welcome email to sign in and set up your Payout
          Bank Details.
        </p>
      </div>

      <SignUp
        routing="path"
        path="/partner/sign-up"
        signInUrl="/partner/sign-in"
        unsafeMetadata={{ intendedRole: "hotel_partner" }}
        forceRedirectUrl="/partner/onboarding"
      />

      <div className="mt-6 flex flex-col sm:flex-row items-center gap-3 text-xs text-neutral-400">
        <span>
          Already have a partner account?{" "}
          <Link
            to="/partner/sign-in"
            className="font-semibold text-amber-300 hover:underline"
          >
            Sign in to Partner Portal
          </Link>
        </span>
        <span className="hidden sm:inline text-neutral-600">|</span>
        <Link to="/become-partner" className="hover:underline text-neutral-300">
          ← Back to Partner Program
        </Link>
      </div>
    </motion.main>
  );
};

export default PartnerSignUpPage;
