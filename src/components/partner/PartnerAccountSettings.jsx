import { Link } from "react-router";
import { useClerk } from "@clerk/clerk-react";
import { toast } from "sonner";
import { ShieldAlert, Trash2, Building2 } from "lucide-react";
import { useDeleteMyPartnerProfileMutation } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function PartnerAccountSettings() {
  const { signOut } = useClerk();
  const [deletePartnerProfile, { isLoading }] =
    useDeleteMyPartnerProfileMutation();

  const handleAction = async (mode) => {
    try {
      const res = await deletePartnerProfile({ mode }).unwrap();
      toast.success(res.message || "Partner profile updated");
      if (mode === "delete_account") {
        await signOut({ redirectUrl: "/" });
      } else {
        window.location.assign("/");
      }
    } catch (err) {
      toast.error(
        err?.data?.message || "Cannot close partner profile at this time"
      );
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <Card className="rounded-2xl border-amber-200 bg-amber-50/40">
        <CardContent className="p-6 space-y-3">
          <h3 className="text-lg font-bold flex items-center gap-2 text-neutral-950">
            <ShieldAlert className="h-5 w-5 text-amber-600" />
            Partner Offboarding &amp; Profile Deletion Guardrails
          </h3>
          <p className="text-sm text-neutral-700 leading-relaxed">
            To protect guests and guarantee you receive every owed payout,
            closing or deleting your hotel partner profile is only permitted
            when:
          </p>
          <ul className="list-disc pl-5 text-xs text-neutral-700 space-y-1">
            <li>
              None of your properties have upcoming <strong>Confirmed</strong>{" "}
              or <strong>Checked-In</strong> stays.
            </li>
            <li>
              All net payouts (<code>Escrow Held</code>, <code>Payable</code>,
              or <code>Overdue</code>) have been settled by StayLux Admin.
            </li>
          </ul>
          <p className="text-xs text-neutral-600">
            See our{" "}
            <Link to="/terms" className="underline font-semibold">
              Terms &amp; Conditions
            </Link>{" "}
            and{" "}
            <Link to="/privacy-policy" className="underline font-semibold">
              Privacy Policy
            </Link>{" "}
            for full details.
          </p>
        </CardContent>
      </Card>

      <div className="grid sm:grid-cols-2 gap-4">
        <Card className="rounded-2xl bg-white">
          <CardContent className="p-6 space-y-4">
            <div className="space-y-1">
              <h4 className="font-bold text-base flex items-center gap-2">
                <Building2 className="h-4 w-4 text-amber-600" />
                Close Partner Profile Only
              </h4>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Unlists all your properties, clears saved payout bank details,
                deactivates hotel offers, and downgrades your account back to a
                standard Guest login.
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={isLoading} className="w-full">
                  Close Partner Profile
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    Close your Hotel Partner profile?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    All your properties will be unlisted immediately, hotel
                    offers deactivated, and your payout bank info cleared.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => handleAction("close_partner")}
                  >
                    Yes, Close Partner Profile
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-red-200 bg-white">
          <CardContent className="p-6 space-y-4">
            <div className="space-y-1">
              <h4 className="font-bold text-base text-red-900 flex items-center gap-2">
                <Trash2 className="h-4 w-4 text-red-600" />
                Delete Entire StayLux Account
              </h4>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Closes all properties, erases payout bank details, anonymizes
                personal data, and permanently deletes your Clerk sign-in
                account.
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="destructive"
                  disabled={isLoading}
                  className="w-full gap-1.5"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Entire Account
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    Permanently delete your entire StayLux account?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    This cannot be undone. All hotel listings will be closed,
                    your bank details erased, and your Clerk account deleted
                    permanently.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep Account</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-red-600 hover:bg-red-700"
                    onClick={() => handleAction("delete_account")}
                  >
                    Yes, Delete Permanently
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
