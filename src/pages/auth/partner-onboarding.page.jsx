import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { useClerk, useSession, useUser } from "@clerk/clerk-react";
import { toast } from "sonner";
import { Building2, Loader2, LogOut, Sparkles } from "lucide-react";
import { useClaimPartnerRoleMutation } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const PartnerOnboardingPage = () => {
  const { user, isLoaded } = useUser();
  const { session } = useSession();
  const { signOut } = useClerk();
  const navigate = useNavigate();
  const [claimPartnerRole] = useClaimPartnerRoleMutation();
  const attemptedRef = useRef(false);
  const [errorMsg, setErrorMsg] = useState("");

  const role = user?.publicMetadata?.role;

  useEffect(() => {
    if (!isLoaded || !user) return;
    if (role === "hotel_partner" || role === "hotel") {
      navigate("/partner", { replace: true });
      return;
    }
    if (role === "admin") {
      navigate("/admin", { replace: true });
      return;
    }
    if (attemptedRef.current) return;
    attemptedRef.current = true;

    (async () => {
      try {
        const res = await claimPartnerRole().unwrap();
        await user.reload();
        if (session?.reload) {
          await session.reload();
        }
        if (res?.role === "hotel_partner") {
          toast.success("Welcome back to the StayLux Hotel Partner Portal!");
          navigate("/partner", { replace: true });
        } else {
          if (res?.status === "pending") {
            toast.info(
              "Your Hotel Partner Acceptance Form is currently under StayLux Admin review."
            );
          } else {
            toast.success(
              "Account signed in! Please complete the Hotel Partner Acceptance Form for Admin review."
            );
          }
          navigate("/become-partner#partner-portal-section", { replace: true });
        }
      } catch (err) {
        setErrorMsg(
          err?.data?.message ||
            "Could not prepare Hotel Partner onboarding on this account."
        );
      }
    })();
  }, [isLoaded, user, role, session, claimPartnerRole, navigate]);

  if (isLoaded && !user) {
    return <Navigate to="/partner/sign-in" replace />;
  }

  if (errorMsg) {
    return (
      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] px-4 py-12 bg-gradient-to-b from-neutral-50 to-white">
        <Card className="max-w-md w-full rounded-3xl border-neutral-200 shadow-lg">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <Sparkles className="h-6 w-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-neutral-950">
              Separate Partner Account Required
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed">
              {errorMsg}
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
    <main className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] px-4 py-12 bg-neutral-950 text-white">
      <div className="text-center space-y-4 max-w-sm">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 mx-auto">
          <Building2 className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-bold">
          Preparing Your Partner Onboarding…
        </h1>
        <p className="text-xs text-neutral-300 leading-relaxed">
          Checking your Hotel Partner status and directing you to the right
          step. This only takes a moment.
        </p>
        <Loader2 className="h-6 w-6 animate-spin text-amber-400 mx-auto" />
      </div>
    </main>
  );
};

export default PartnerOnboardingPage;
