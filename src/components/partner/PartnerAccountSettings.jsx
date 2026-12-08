import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useClerk } from "@clerk/clerk-react";
import { toast } from "sonner";
import {
  Building2,
  CheckCircle2,
  KeyRound,
  Landmark,
  Save,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import {
  useGetMyPartnerProfileQuery,
  useUpdateMyPartnerProfileMutation,
  useDeleteMyPartnerProfileMutation,
} from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { FormCardSkeleton } from "@/components/common/skeletons";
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
  const { data, isLoading: loadingProfile } = useGetMyPartnerProfileQuery();
  const [updateProfile, { isLoading: isSaving }] =
    useUpdateMyPartnerProfileMutation();
  const [deletePartnerProfile, { isLoading }] =
    useDeleteMyPartnerProfileMutation();

  const [form, setForm] = useState({
    businessName: "",
    contactName: "",
    contactEmail: "",
    contactPhone: "",
    whatsappNumber: "",
    city: "",
    country: "",
    bankName: "",
    branchName: "",
    accountName: "",
    accountNumber: "",
    swiftCode: "",
  });

  useEffect(() => {
    const p = data?.profile;
    if (!p) return;
    setForm({
      businessName: p.businessName || "",
      contactName: p.contactName || "",
      contactEmail: p.contactEmail || "",
      contactPhone: p.contactPhone || "",
      whatsappNumber: p.whatsappNumber || "",
      city: p.city || "",
      country: p.country || "",
      bankName: p.payoutBankDetails?.bankName || "",
      branchName: p.payoutBankDetails?.branchName || "",
      accountName: p.payoutBankDetails?.accountName || "",
      accountNumber: p.payoutBankDetails?.accountNumber || "",
      swiftCode: p.payoutBankDetails?.swiftCode || "",
    });
  }, [data]);

  const profile = data?.profile;
  const hasBankSaved = Boolean(profile?.payoutBankDetails?.accountNumber);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await updateProfile({
        businessName: form.businessName.trim(),
        contactName: form.contactName.trim(),
        contactEmail: form.contactEmail.trim(),
        contactPhone: form.contactPhone.trim(),
        whatsappNumber: form.whatsappNumber.trim(),
        city: form.city.trim(),
        country: form.country.trim(),
        payoutBankDetails: {
          bankName: form.bankName.trim(),
          branchName: form.branchName.trim(),
          accountName: form.accountName.trim(),
          accountNumber: form.accountNumber.trim(),
          swiftCode: form.swiftCode.trim(),
        },
      }).unwrap();
      toast.success(res?.message || "Partner profile & payout bank saved!");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save partner profile");
    }
  };

  const handleDismissOtpNotice = async () => {
    try {
      await updateProfile({ mustChangePassword: false }).unwrap();
      toast.success("Password update acknowledged.");
    } catch {
      toast.error("Could not update status");
    }
  };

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

  if (loadingProfile) {
    return <FormCardSkeleton fields={6} />;
  }

  return (
    <div className="max-w-4xl space-y-6">
      {profile?.mustChangePassword && (
        <Card className="rounded-2xl border-blue-200 bg-blue-50/70">
          <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-blue-950 flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-blue-600" />
                One-Time Password Active — Please Update Your Password
              </h3>
              <p className="text-xs text-blue-900">
                Your account was created with a One-Time Password. Click your
                account avatar in the sidebar footer →{" "}
                <strong>Manage account → Security</strong> to set your own
                permanent password.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleDismissOtpNotice}
              className="shrink-0 bg-white"
            >
              I&apos;ve Updated My Password
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Separate Partner Business Profile & Payout Bank Account */}
      <form onSubmit={handleSaveProfile} className="space-y-5">
        <Card className="rounded-2xl bg-white">
          <CardContent className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-amber-600" />
                  Hotel Partner Business Profile
                </h3>
                <p className="text-xs text-muted-foreground">
                  Your separate partner profile kept strictly private for
                  StayLux Admin coordination (never shared publicly with
                  guests).
                </p>
              </div>
              <Badge
                className={
                  hasBankSaved
                    ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100 gap-1"
                    : "bg-amber-100 text-amber-900 hover:bg-amber-100"
                }
              >
                {hasBankSaved ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Payout Bank Ready
                  </>
                ) : (
                  "Payout Bank Pending"
                )}
              </Badge>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Hotel / Business Name
                </label>
                <Input
                  value={form.businessName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, businessName: e.target.value }))
                  }
                  placeholder="Ocean Breeze Resort"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Primary Contact Person
                </label>
                <Input
                  value={form.contactName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactName: e.target.value }))
                  }
                  placeholder="General Manager Name"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Internal Admin Email (Booking &amp; Cancellation Alerts)
                </label>
                <Input
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactEmail: e.target.value }))
                  }
                  placeholder="reservations@hotel.com"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Internal Admin WhatsApp
                </label>
                <Input
                  value={form.whatsappNumber}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, whatsappNumber: e.target.value }))
                  }
                  placeholder="+94771234567"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Internal Phone
                </label>
                <Input
                  value={form.contactPhone}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactPhone: e.target.value }))
                  }
                  placeholder="+94112345678"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold block mb-1">
                    City
                  </label>
                  <Input
                    value={form.city}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, city: e.target.value }))
                    }
                    placeholder="Colombo"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">
                    Country
                  </label>
                  <Input
                    value={form.country}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, country: e.target.value }))
                    }
                    placeholder="Sri Lanka"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className={`rounded-2xl bg-white ${
            !hasBankSaved ? "border-amber-300 ring-1 ring-amber-200" : ""
          }`}
        >
          <CardContent className="p-6 space-y-4">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Landmark className="h-5 w-5 text-emerald-600" />
                Payout Bank Account Details
              </h3>
              <p className="text-xs text-muted-foreground">
                Required to receive your net payouts (Gross minus website
                commission) from StayLux Admin. Saving here also auto-fills any
                of your properties that don&apos;t have a property-specific bank
                account yet.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Bank Name *
                </label>
                <Input
                  required
                  value={form.bankName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, bankName: e.target.value }))
                  }
                  placeholder="e.g. Commercial Bank of Ceylon"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Branch Name
                </label>
                <Input
                  value={form.branchName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, branchName: e.target.value }))
                  }
                  placeholder="e.g. Colombo 03"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Account Holder Name *
                </label>
                <Input
                  required
                  value={form.accountName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, accountName: e.target.value }))
                  }
                  placeholder="Hotel Hospitality (Pvt) Ltd"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Account Number *
                </label>
                <Input
                  required
                  value={form.accountNumber}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, accountNumber: e.target.value }))
                  }
                  placeholder="e.g. 200071001001"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  SWIFT / BIC Code (Optional)
                </label>
                <Input
                  value={form.swiftCode}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, swiftCode: e.target.value }))
                  }
                  placeholder="e.g. CCEYLKLX"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                disabled={isSaving}
                className="bg-neutral-950 hover:bg-neutral-800 text-white gap-1.5"
              >
                <Save className="h-4 w-4" />
                {isSaving
                  ? "Saving..."
                  : "Save Partner Profile & Payout Bank"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* Offboarding & Profile Deletion Guardrails */}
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
                standard login.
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
                    className="bg-red-600 hover:bg-red-700 text-white"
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
