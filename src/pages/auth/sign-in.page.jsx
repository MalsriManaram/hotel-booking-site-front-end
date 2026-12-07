import { SignIn, useUser } from "@clerk/clerk-react";
import { motion } from "framer-motion";
import { Link, Navigate } from "react-router";
import { Building2, Sparkles } from "lucide-react";

const SignInPage = () => {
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
          <Sparkles className="h-3.5 w-3.5" /> Traveler Account
        </span>
        <h1 className="font-display text-3xl font-bold text-neutral-950">
          Guest Sign In
        </h1>
        <p className="text-xs text-neutral-500">
          Access your reservations, saved wishlists, and exclusive member offers.
        </p>
      </div>

      <SignIn
        routing="path"
        path="/sign-in"
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/"
      />

      <div className="mt-6 text-center text-xs text-neutral-600">
        Are you a hotel owner or property manager?{" "}
        <Link
          to="/partner/sign-in"
          className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
        >
          <Building2 className="h-3.5 w-3.5" />
          Sign in to the Hotel Partner Portal
        </Link>
      </div>
    </motion.main>
  );
};

export default SignInPage;
