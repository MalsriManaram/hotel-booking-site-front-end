import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useClerk } from "@clerk/clerk-react";
import { toast } from "sonner";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  KeyRound,
  Landmark,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  useGetMyPartnerProfileQuery,
  useUpdateMyPartnerProfileMutation,
  useDeleteMyPartnerProfileMutation,
} from "@/lib/api";
import { FormCardSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

export default function PartnerAccountSettings({
  section = "profile",
  onOpenPayouts,
}) {
  const { signOut } = useClerk();
  const { data: profileData, isLoading: loadingProfile } =
    useGetMyPartnerProfileQuery();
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
    const p = profileData?.profile;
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
  }, [profileData]);

  const profile = profileData?.profile;
  const hasBankSaved = Boolean(profile?.payoutBankDetails?.accountNumber);

  const handleSaveBusinessProfile = async (e) => {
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
      }).unwrap();
      toast.success(res?.message || "Partner business profile saved!");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save business profile");
    }
  };

  const handleSaveBankDetails = async (e) => {
    e.preventDefault();
    try {
      const res = await updateProfile({
        payoutBankDetails: {
          bankName: form.bankName.trim(),
          branchName: form.branchName.trim(),
          accountName: form.accountName.trim(),
          accountNumber: form.accountNumber.trim(),
          swiftCode: form.swiftCode.trim(),
        },
      }).unwrap();
      toast.success(
        res?.message || "Payout bank details saved and synced to all properties!"
      );
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save payout bank details");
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

  // Dedicated Payout Bank Details View (separate from Net Payouts & Business Profile)
  if (section === "bank") {
    return (
      <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <form onSubmit={handleSaveBankDetails} className="xl:col-span-8">
          <Card
            className={`rounded-xl bg-white shadow-xs ${
              !hasBankSaved
                ? "border-amber-300 ring-1 ring-amber-200"
                : "border-neutral-200/90"
            }`}
          >
            <CardContent className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-100">
                <div>
                  <h3 className="text-sm font-bold flex items-center gap-2 text-neutral-950">
                    <Landmark className="h-4 w-4 text-emerald-600" />
                    Payout Bank Account Details
                  </h3>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    StayLux Admin transfers verified net payouts every 24h to
                    this bank account and automatically syncs it across all your
                    properties.
                  </p>
                </div>
                <Badge
                  className={
                    hasBankSaved
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-50 gap-1 text-[11px]"
                      : "bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-50 text-[11px]"
                  }
                >
                  {hasBankSaved ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" /> Payout Bank Ready
                    </>
                  ) : (
                    "Action Required"
                  )}
                </Badge>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-semibold text-neutral-700 block mb-1">
                    Bank Name *
                  </label>
                  <Input
                    required
                    className="h-9 text-xs bg-white"
                    value={form.bankName}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, bankName: e.target.value }))
                    }
                    placeholder="e.g. Commercial Bank of Ceylon PLC"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-700 block mb-1">
                    Branch Name
                  </label>
                  <Input
                    className="h-9 text-xs bg-white"
                    value={form.branchName}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, branchName: e.target.value }))
                    }
                    placeholder="e.g. Colombo 03"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-neutral-700 block mb-1">
                    Account Holder Name *
                  </label>
                  <Input
                    required
                    className="h-9 text-xs bg-white"
                    value={form.accountName}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, accountName: e.target.value }))
                    }
                    placeholder="Registered hotel business account name"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-700 block mb-1">
                    Account Number *
                  </label>
                  <Input
                    required
                    className="h-9 text-xs bg-white font-mono"
                    value={form.accountNumber}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, accountNumber: e.target.value }))
                    }
                    placeholder="e.g. 200071001001"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-700 block mb-1">
                    SWIFT / BIC Code (Optional)
                  </label>
                  <Input
                    className="h-9 text-xs bg-white font-mono"
                    value={form.swiftCode}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, swiftCode: e.target.value }))
                    }
                    placeholder="e.g. CCEYLKLX"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-neutral-100">
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSaving}
                  className="h-9 px-5 bg-[#081513] hover:bg-[#102924] text-white gap-1.5 rounded-lg text-xs font-semibold"
                >
                  <Save className="h-3.5 w-3.5 text-emerald-400" />
                  {isSaving ? "Saving..." : "Save Payout Bank Details"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>

        <div className="xl:col-span-4 space-y-4">
          <Card className="rounded-xl bg-white border-neutral-200/90 shadow-xs">
            <CardContent className="p-5 space-y-3">
              <h4 className="text-sm font-bold text-neutral-950 flex items-center gap-2">
                <Clock className="h-4 w-4 text-emerald-600" />
                24-Hour Net Payout Cycle
              </h4>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Once StayLux Admin verifies a guest&apos;s bank transfer, your
                net payout (Gross booking amount minus platform commission) is
                dispatched to this bank account on our{" "}
                <strong>24-hour settlement cycle</strong>.
              </p>
              <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-3 text-[11px] text-emerald-900 flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  Your bank account details are strictly private and visible
                  only to you and StayLux Finance Admin.
                </span>
              </div>
              {onOpenPayouts && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onOpenPayouts}
                  className="w-full h-9 rounded-lg text-xs font-semibold gap-1.5"
                >
                  View Net Payouts Ledger
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Dedicated Business Profile & Account Management View
  return (
    <div className="w-full space-y-4">
      {profile?.mustChangePassword && (
        <Card className="rounded-xl border-blue-200 bg-blue-50/70">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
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
              className="shrink-0 bg-white h-8 text-xs"
            >
              I&apos;ve Updated My Password
            </Button>
          </CardContent>
        </Card>
      )}

      <form onSubmit={handleSaveBusinessProfile}>
        <Card className="rounded-xl bg-white border-neutral-200/90 shadow-xs">
          <CardContent className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-100">
              <div>
                <h3 className="text-sm font-bold flex items-center gap-2 text-neutral-950">
                  <Building2 className="h-4 w-4 text-amber-600" />
                  Hotel Partner Business Profile
                </h3>
                <p className="text-[11px] text-neutral-500 mt-0.5">
                  Internal business contact details kept strictly private for
                  StayLux Admin coordination (never displayed to guests).
                </p>
              </div>
              <Button
                type="submit"
                size="sm"
                disabled={isSaving}
                className="h-9 px-4 bg-[#081513] hover:bg-[#102924] text-white gap-1.5 rounded-lg text-xs font-semibold"
              >
                <Save className="h-3.5 w-3.5 text-emerald-400" />
                {isSaving ? "Saving..." : "Save Business Profile"}
              </Button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div>
                <label className="text-xs font-semibold text-neutral-700 block mb-1">
                  Hotel / Business Name
                </label>
                <Input
                  className="h-9 text-xs bg-white"
                  value={form.businessName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, businessName: e.target.value }))
                  }
                  placeholder="Ocean Breeze Resort"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-neutral-700 block mb-1">
                  Primary Contact Person
                </label>
                <Input
                  className="h-9 text-xs bg-white"
                  value={form.contactName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactName: e.target.value }))
                  }
                  placeholder="General Manager Name"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-neutral-700 block mb-1">
                  Internal Admin Email (Alerts)
                </label>
                <Input
                  type="email"
                  className="h-9 text-xs bg-white"
                  value={form.contactEmail}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactEmail: e.target.value }))
                  }
                  placeholder="reservations@hotel.com"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-neutral-700 block mb-1">
                  Internal Admin WhatsApp
                </label>
                <Input
                  className="h-9 text-xs bg-white"
                  value={form.whatsappNumber}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, whatsappNumber: e.target.value }))
                  }
                  placeholder="+94771234567"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-neutral-700 block mb-1">
                  Internal Phone
                </label>
                <Input
                  className="h-9 text-xs bg-white"
                  value={form.contactPhone}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactPhone: e.target.value }))
                  }
                  placeholder="+94112345678"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-neutral-700 block mb-1">
                    City
                  </label>
                  <Input
                    className="h-9 text-xs bg-white"
                    value={form.city}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, city: e.target.value }))
                    }
                    placeholder="Colombo"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-700 block mb-1">
                    Country
                  </label>
                  <Input
                    className="h-9 text-xs bg-white"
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
      </form>

      {/* Offboarding & Profile Deletion Guardrails */}
      <Card className="rounded-xl border-amber-200 bg-amber-50/40 shadow-xs">
        <CardContent className="p-4 sm:p-5 space-y-2">
          <h3 className="text-sm font-bold flex items-center gap-2 text-neutral-950">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            Partner Offboarding &amp; Profile Deletion Guardrails
          </h3>
          <p className="text-xs text-neutral-700 leading-relaxed">
            Closing or deleting your partner profile is permitted only when none
            of your properties have upcoming <strong>Confirmed</strong> or{" "}
            <strong>Checked-In</strong> stays and all net payouts (
            <code>Escrow Held</code>, <code>Payable</code>, or{" "}
            <code>Overdue</code>) have been settled by StayLux Admin. See our{" "}
            <Link to="/terms" className="underline font-semibold">
              Terms &amp; Conditions
            </Link>{" "}
            and{" "}
            <Link to="/privacy-policy" className="underline font-semibold">
              Privacy Policy
            </Link>
            .
          </p>
        </CardContent>
      </Card>

      <div className="grid sm:grid-cols-2 gap-4">
        <Card className="rounded-xl bg-white border-neutral-200/90 shadow-xs">
          <CardContent className="p-4 sm:p-5 flex flex-col justify-between gap-3 h-full">
            <div className="space-y-1">
              <h4 className="font-bold text-sm flex items-center gap-2">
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
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isLoading}
                  className="w-full h-9 rounded-lg text-xs"
                >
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

        <Card className="rounded-xl border-red-200 bg-white shadow-xs">
          <CardContent className="p-4 sm:p-5 flex flex-col justify-between gap-3 h-full">
            <div className="space-y-1">
              <h4 className="font-bold text-sm text-red-900 flex items-center gap-2">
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
                  size="sm"
                  variant="destructive"
                  disabled={isLoading}
                  className="w-full h-9 rounded-lg text-xs gap-1.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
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
