import { useState } from "react";
import { toast } from "sonner";
import {
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Plus,
  ShieldBan,
  XCircle,
} from "lucide-react";
import {
  useGetAdminPartnerApplicationsQuery,
  useCreatePartnerManuallyAdminMutation,
  useReviewPartnerApplicationMutation,
  useRevokePartnerAccessMutation,
} from "@/lib/api";
import {
  FilamentBadge,
  FilamentTable,
} from "@/components/portal/FilamentTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const EMPTY_MANUAL_FORM = {
  businessName: "",
  contactName: "",
  contactEmail: "",
  username: "",
  contactPhone: "",
  whatsappNumber: "",
  city: "",
  country: "",
  notes: "",
};

const APP_STATUS_TONE = {
  approved: { tone: "success", label: "Approved" },
  pending: { tone: "warning", label: "Pending Review" },
  rejected: { tone: "danger", label: "Rejected" },
};

export default function AdminPartnersManager() {
  const { data, isLoading, isError, refetch } =
    useGetAdminPartnerApplicationsQuery();
  const [createManualPartner, { isLoading: isCreating }] =
    useCreatePartnerManuallyAdminMutation();
  const [reviewApp] = useReviewPartnerApplicationMutation();
  const [revokeAccess] = useRevokePartnerAccessMutation();
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [manualForm, setManualForm] = useState(EMPTY_MANUAL_FORM);
  const [createdResult, setCreatedResult] = useState(null);
  const [copiedOtp, setCopiedOtp] = useState(false);

  const apps = data?.applications || [];
  const counts = apps.reduce(
    (acc, a) => {
      const st = a.status || "pending";
      acc[st] = (acc[st] || 0) + 1;
      return acc;
    },
    { pending: 0, approved: 0, rejected: 0 }
  );

  const normalizedSearch = search.trim().toLowerCase();
  const filtered = apps.filter((a) => {
    if (filter !== "ALL" && a.status !== filter) return false;
    if (!normalizedSearch) return true;
    const haystack = [
      a.businessName,
      a.applicantName,
      a.applicantEmail,
      a.contactEmail,
      a.city,
      a.country,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedSearch);
  });

  const handleOpenCreate = () => {
    setManualForm(EMPTY_MANUAL_FORM);
    setCreatedResult(null);
    setCopiedOtp(false);
    setCreateOpen(true);
  };

  const handleCreateManual = async (e) => {
    e.preventDefault();
    try {
      const res = await createManualPartner(manualForm).unwrap();
      setCreatedResult(res);
      toast.success(
        res?.message || "Hotel Partner created with One-Time Password!"
      );
    } catch (err) {
      toast.error(err?.data?.message || "Failed to create Hotel Partner");
    }
  };

  const handleCopyOtp = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedOtp(true);
      toast.success("Copied login credentials to clipboard");
      setTimeout(() => setCopiedOtp(false), 2500);
    } catch {
      toast.info(`One-Time Password: ${text}`);
    }
  };

  const handleReview = async (app, status) => {
    let rejectionReason = "";
    if (status === "rejected") {
      rejectionReason =
        window.prompt(`Reason for rejecting ${app.businessName}:`) || "";
    }
    try {
      const res = await reviewApp({
        id: app._id,
        status,
        rejectionReason,
      }).unwrap();
      toast.success(
        res?.message ||
          (status === "approved"
            ? `${app.businessName} approved! Welcome email sent.`
            : `Application for ${app.businessName} rejected.`)
      );
    } catch (err) {
      toast.error(err?.data?.message || "Failed to review application");
    }
  };

  const handleRevoke = async (app) => {
    const reason =
      window.prompt(
        `Reason for revoking partner access for ${app.businessName}:`
      ) || "";
    try {
      await revokeAccess({ id: app._id, reason }).unwrap();
      toast.success(`Partner access revoked for ${app.businessName}`);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to revoke access");
    }
  };

  const tabs = [
    { id: "ALL", label: "All", count: apps.length },
    { id: "pending", label: "Pending", count: counts.pending, tone: "warning" },
    { id: "approved", label: "Approved", count: counts.approved, tone: "success" },
    { id: "rejected", label: "Rejected", count: counts.rejected, tone: "danger" },
  ];

  const columns = [
    { key: "business", label: "Business / Property Group" },
    { key: "applicant", label: "Applicant & Contact" },
    { key: "location", label: "Location & Scope" },
    { key: "status", label: "Status" },
    { key: "actions", label: "Actions", align: "right" },
  ];

  return (
    <>
      <FilamentTable
        title="Hotel Partners & Acceptance Forms"
        description="Add Hotel Partners manually (sends welcome email + One-Time Password) or review Google/Facebook/Email partner applications."
        tabs={tabs}
        activeTab={filter}
        onTabChange={setFilter}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search business, applicant, or city..."
        headerActions={
          <Button
            size="sm"
            onClick={handleOpenCreate}
            className="h-9 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white gap-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5 text-amber-400" />
            Add Partner Manually
          </Button>
        }
        columns={columns}
        rows={filtered}
        isLoading={isLoading}
        isError={isError}
        errorMessage="Could not load partner applications from the server."
        onRetry={refetch}
        emptyTitle="No partner records found"
        emptyDescription="Add a hotel partner manually or wait for partner acceptance forms to arrive."
        renderRow={(app) => {
          const stMeta =
            APP_STATUS_TONE[app.status] || APP_STATUS_TONE.pending;

          return (
            <>
              <td className="px-4 py-3.5 min-w-[200px]">
                <p className="font-semibold text-neutral-950">
                  {app.businessName}
                </p>
                {app.notes && (
                  <p
                    className="text-[11px] text-neutral-500 italic truncate max-w-[220px] mt-0.5"
                    title={app.notes}
                  >
                    &ldquo;{app.notes}&rdquo;
                  </p>
                )}
                {app.rejectionReason && (
                  <p className="text-[11px] text-red-600 mt-0.5">
                    Note: {app.rejectionReason}
                  </p>
                )}
              </td>

              <td className="px-4 py-3.5 min-w-[210px]">
                <p className="font-medium text-neutral-900">
                  {app.applicantName}
                </p>
                <p className="text-[11px] text-neutral-500 truncate max-w-[210px]">
                  {app.contactEmail || app.applicantEmail}
                </p>
                {(app.contactPhone || app.whatsappNumber) && (
                  <p className="text-[11px] text-neutral-500 font-mono">
                    {app.contactPhone}
                    {app.whatsappNumber ? ` · WA: ${app.whatsappNumber}` : ""}
                  </p>
                )}
              </td>

              <td className="px-4 py-3.5 whitespace-nowrap">
                <p className="text-neutral-900">
                  {app.city || "—"}
                  {app.country ? `, ${app.country}` : ""}
                </p>
                <p className="text-[11px] text-neutral-500 tabular-nums">
                  {app.propertyCount || 1}{" "}
                  {(app.propertyCount || 1) === 1 ? "property" : "properties"}
                </p>
              </td>

              <td className="px-4 py-3.5 whitespace-nowrap">
                <FilamentBadge tone={stMeta.tone}>{stMeta.label}</FilamentBadge>
              </td>

              <td className="px-4 py-3.5 text-right whitespace-nowrap">
                <div className="inline-flex items-center justify-end gap-1.5">
                  {app.status !== "approved" && (
                    <Button
                      size="sm"
                      onClick={() => handleReview(app, "approved")}
                      className="h-7 px-2.5 text-[11px] rounded-md bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Approve &amp; Welcome
                    </Button>
                  )}
                  {app.status === "pending" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReview(app, "rejected")}
                      className="h-7 px-2.5 text-[11px] rounded-md text-red-600 border-red-200 hover:bg-red-50 gap-1"
                    >
                      <XCircle className="h-3 w-3" />
                      Reject
                    </Button>
                  )}
                  {app.status === "approved" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleRevoke(app)}
                      className="h-7 px-2.5 text-[11px] rounded-md text-red-600 border-red-200 hover:bg-red-50 gap-1"
                    >
                      <ShieldBan className="h-3 w-3" />
                      Revoke
                    </Button>
                  )}
                </div>
              </td>
            </>
          );
        }}
      />

      {/* Manual Hotel Partner Creation Modal (Generates One-Time Password + Sends Welcome Email) */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-amber-600" />
              Add Hotel Partner Manually
            </DialogTitle>
          </DialogHeader>

          {createdResult ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 space-y-2">
                <p className="text-sm font-bold text-emerald-950 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Hotel Partner Account Created!
                </p>
                <p className="text-xs text-emerald-900">
                  {createdResult.emailSent
                    ? `A welcome email with the login details and One-Time Password has been sent to ${createdResult.partner?.email}.`
                    : `Account created! Copy and share the One-Time Password below with ${createdResult.partner?.email}.`}
                </p>
              </div>

              <div className="rounded-xl border bg-neutral-50 p-4 space-y-2 text-xs">
                <p>
                  <strong>Hotel / Group:</strong>{" "}
                  {createdResult.partner?.businessName}
                </p>
                <p>
                  <strong>Login Identifier:</strong>{" "}
                  <code className="bg-white border px-2 py-0.5 rounded font-mono">
                    {createdResult.loginIdentifier}
                  </code>
                </p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <p>
                    <strong>One-Time Password:</strong>{" "}
                    <code className="bg-amber-100 border border-amber-300 text-amber-950 px-2 py-0.5 rounded font-mono font-bold text-sm">
                      {createdResult.oneTimePassword}
                    </code>
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="gap-1 h-8"
                    onClick={() =>
                      handleCopyOtp(
                        `StayLux Partner Login\nLogin: ${createdResult.loginIdentifier}\nOne-Time Password: ${createdResult.oneTimePassword}`
                      )
                    }
                  >
                    {copiedOtp ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground">
                The partner will be prompted inside their Partner Portal to
                change this One-Time Password and update their Payout Bank
                Details as soon as possible.
              </p>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleOpenCreate}
                >
                  Add Another Partner
                </Button>
                <Button type="button" onClick={() => setCreateOpen(false)}>
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCreateManual} className="space-y-3.5">
              <p className="text-xs text-muted-foreground">
                Creates an approved Clerk <code>hotel_partner</code> account
                with a dedicated Partner Profile, generates a One-Time Password,
                and emails the partner with instructions to log in and add their
                payout bank details.
              </p>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold block mb-1">
                    Hotel / Business Name *
                  </label>
                  <Input
                    required
                    value={manualForm.businessName}
                    onChange={(e) =>
                      setManualForm((p) => ({
                        ...p,
                        businessName: e.target.value,
                      }))
                    }
                    placeholder="e.g. Ocean Breeze Resort"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">
                    Contact Person Name *
                  </label>
                  <Input
                    required
                    value={manualForm.contactName}
                    onChange={(e) =>
                      setManualForm((p) => ({
                        ...p,
                        contactName: e.target.value,
                      }))
                    }
                    placeholder="e.g. Nimal Perera"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold block mb-1">
                    Partner Email (Receives OTP) *
                  </label>
                  <Input
                    required
                    type="email"
                    value={manualForm.contactEmail}
                    onChange={(e) =>
                      setManualForm((p) => ({
                        ...p,
                        contactEmail: e.target.value,
                      }))
                    }
                    placeholder="manager@hotel.com"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">
                    Username (Optional — auto-generated)
                  </label>
                  <Input
                    value={manualForm.username}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, username: e.target.value }))
                    }
                    placeholder="partner_ocean_breeze"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold block mb-1">
                    Phone
                  </label>
                  <Input
                    value={manualForm.contactPhone}
                    onChange={(e) =>
                      setManualForm((p) => ({
                        ...p,
                        contactPhone: e.target.value,
                      }))
                    }
                    placeholder="+94112345678"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">
                    Internal Admin WhatsApp
                  </label>
                  <Input
                    value={manualForm.whatsappNumber}
                    onChange={(e) =>
                      setManualForm((p) => ({
                        ...p,
                        whatsappNumber: e.target.value,
                      }))
                    }
                    placeholder="+94771234567"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold block mb-1">
                    City
                  </label>
                  <Input
                    value={manualForm.city}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, city: e.target.value }))
                    }
                    placeholder="Galle"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">
                    Country
                  </label>
                  <Input
                    value={manualForm.country}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, country: e.target.value }))
                    }
                    placeholder="Sri Lanka"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">
                  Internal Notes (Optional)
                </label>
                <Textarea
                  rows={2}
                  value={manualForm.notes}
                  onChange={(e) =>
                    setManualForm((p) => ({ ...p, notes: e.target.value }))
                  }
                  placeholder="Contract terms or property onboarding notes..."
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCreateOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isCreating}
                  className="bg-neutral-950 hover:bg-neutral-800 text-white"
                >
                  {isCreating
                    ? "Creating Partner..."
                    : "Create Partner & Send OTP"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
