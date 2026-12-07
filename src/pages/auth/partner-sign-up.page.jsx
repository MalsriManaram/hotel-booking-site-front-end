import { SignUp, useUser } from "@clerk/clerk-react";
import { motion } from "framer-motion";
import { Link, Navigate } from "react-router";
import { Building2 } from "lucide-react";

const PartnerSignUpPage = () => {
  const { user, isLoaded } = useUser();

  if (isLoaded && user) {
    const role = user.publicMetadata?.role;
    if (role === "hotel_partner" || role === "hotel") {
      return <Navigate to="/partner" replace />;
    }
    if (role === "admin") {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/become-partner" replace />;
  }

  return (
    <motion.main
      initial={{ opacity: 0, y: -24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] px-4 py-12 bg-gradient-to-b from-emerald-50/40 to-white"
    >
      <div className="mb-6 text-center space-y-1.5 max-w-md">
        <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-emerald-700 font-semibold border border-emerald-200 bg-emerald-50 px-3 py-1 rounded-full">
          <Building2 className="h-3.5 w-3.5" /> Partner Onboarding
        </span>
        <h1 className="font-display text-3xl font-bold text-neutral-950 pt-1">
          Register as a Hotel Partner
        </h1>
        <p className="text-xs text-neutral-600">
          Step 1: Create your partner login. Step 2: Submit your property
          details for StayLux approval.
        </p>
      </div>

      <SignUp
        routing="path"
        path="/partner/sign-up"
        signInUrl="/partner/sign-in"
        forceRedirectUrl="/become-partner"
      />

      <div className="mt-6 text-xs text-neutral-600">
        Already have a partner account?{" "}
        <Link
          to="/partner/sign-in"
          className="font-semibold text-emerald-700 hover:underline"
        >
          Sign in to Partner Portal
        </Link>
      </div>
    </motion.main>
  );
};

export default PartnerSignUpPage;
