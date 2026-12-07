import { SignIn, useClerk, useUser } from "@clerk/clerk-react";
import { motion } from "framer-motion";
import { Link, Navigate } from "react-router";
import { Lock, LogOut, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

// Hidden direct-URL Admin Login portal (/admin/sign-in).
// Not linked anywhere in guest or hotel partner navigation.
const AdminSignInPage = () => {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();

  if (isLoaded && user) {
    const role = user.publicMetadata?.role;
    if (role === "admin") {
      return <Navigate to="/admin" replace />;
    }

    const isPartner = role === "hotel_partner" || role === "hotel";
    return (
      <main className="flex items-center justify-center min-h-[calc(100vh-80px)] px-4 py-12 bg-neutral-950 text-white">
        <Card className="max-w-md w-full rounded-2xl bg-neutral-900 border-neutral-800 text-white">
          <CardContent className="p-8 text-center space-y-4">
            <ShieldAlert className="h-10 w-10 text-amber-400 mx-auto" />
            <h1 className="text-xl font-bold">Administrator Access Required</h1>
            <p className="text-xs text-neutral-400 leading-relaxed">
              The account you are currently signed in with does not have
              administrator privileges. Sign out to switch to an authorized
              admin account, or return to your portal.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
              <Button
                variant="outline"
                onClick={() => signOut({ redirectUrl: "/admin/sign-in" })}
                className="bg-transparent border-neutral-700 text-white hover:bg-white/10 gap-1.5"
              >
                <LogOut className="h-4 w-4" /> Switch Account
              </Button>
              <Button
                asChild
                className="bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold"
              >
                <Link to={isPartner ? "/partner" : "/"}>
                  {isPartner ? "Go to Partner Portal" : "Return Home"}
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <motion.main
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] px-4 py-12 bg-neutral-950 text-white"
    >
      <div className="mb-6 text-center space-y-1.5 max-w-md">
        <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.22em] text-amber-400 font-semibold border border-amber-400/30 bg-amber-500/10 px-3 py-1 rounded-full">
          <Lock className="h-3 w-3" /> Restricted Console
        </span>
        <h1 className="font-display text-3xl font-bold text-white pt-1">
          StayLux Admin Sign In
        </h1>
        <p className="text-xs text-neutral-400">
          Authorized platform administrators only.
        </p>
      </div>

      <SignIn
        routing="path"
        path="/admin/sign-in"
        forceRedirectUrl="/admin"
        appearance={{
          elements: {
            footerAction: "hidden",
          },
        }}
      />
    </motion.main>
  );
};

export default AdminSignInPage;
