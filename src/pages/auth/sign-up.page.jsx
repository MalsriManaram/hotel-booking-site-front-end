import { SignUp, useUser } from "@clerk/clerk-react";
import { motion } from "framer-motion";
import { Link, Navigate } from "react-router";
import { Building2, Sparkles } from "lucide-react";

const SignUpPage = () => {
  const { user, isLoaded } = useUser();

  if (isLoaded && user) {
    const role = user.publicMetadata?.role;
    if (role === "admin") return <Navigate to="/admin" replace />;
    if (role === "hotel_partner" || role === "hotel") {
      return <Navigate to="/partner" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return (
    <motion.main
      initial={{ opacity: 0, y: -24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] px-4 py-12"
    >
      <div className="mb-6 text-center space-y-1.5 max-w-md">
        <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-amber-600 font-semibold">
          <Sparkles className="h-3.5 w-3.5" /> Join StayLux
        </span>
        <h1 className="font-display text-3xl font-bold text-neutral-950">
          Create Guest Account
        </h1>
        <p className="text-xs text-neutral-500">
          Book curated stays worldwide and manage your trips in one place.
        </p>
      </div>

      <SignUp
        routing="path"
        path="/sign-up"
        signInUrl="/sign-in"
        unsafeMetadata={{ intendedRole: "user" }}
        fallbackRedirectUrl="/"
      />

      <div className="mt-6 text-center text-xs text-neutral-600">
        Representing a hotel or resort?{" "}
        <Link
          to="/become-partner"
          className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:underline"
        >
          <Building2 className="h-3.5 w-3.5" />
          Learn about the StayLux Partner Program
        </Link>
      </div>
    </motion.main>
  );
};

export default SignUpPage;
