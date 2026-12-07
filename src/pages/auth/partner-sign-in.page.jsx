import { SignIn, useUser } from "@clerk/clerk-react";
import { motion } from "framer-motion";
import { Link, Navigate } from "react-router";
import { Building2 } from "lucide-react";

const PartnerSignInPage = () => {
  const { user, isLoaded } = useUser();

  if (isLoaded && user) {
    const role = user.publicMetadata?.role;
    if (role === "hotel_partner" || role === "hotel") {
      return <Navigate to="/partner" replace />;
    }
    if (role === "admin") {
      return <Navigate to="/admin" replace />;
    }
    // Regular user who signed in on partner login -> send to partner onboarding/status page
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
          <Building2 className="h-3.5 w-3.5" /> Hotel Partner Extranet
        </span>
        <h1 className="font-display text-3xl font-bold text-neutral-950 pt-1">
          Hotel Partner Sign In
        </h1>
        <p className="text-xs text-neutral-600">
          Manage your hotel properties, live room availability, direct WhatsApp
          reservations, hotel offers, and commission statements.
        </p>
      </div>

      <SignIn
        routing="path"
        path="/partner/sign-in"
        signUpUrl="/partner/sign-up"
        forceRedirectUrl="/partner"
      />

      <div className="mt-6 flex flex-col sm:flex-row items-center gap-3 text-xs text-neutral-600">
        <span>
          New hotel partner?{" "}
          <Link
            to="/partner/sign-up"
            className="font-semibold text-emerald-700 hover:underline"
          >
            Create Partner Account &amp; Apply
          </Link>
        </span>
        <span className="hidden sm:inline text-neutral-300">|</span>
        <Link to="/sign-in" className="hover:underline text-neutral-500">
          Looking for Guest Sign In?
        </Link>
      </div>
    </motion.main>
  );
};

export default PartnerSignInPage;
