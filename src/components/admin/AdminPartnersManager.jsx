import { useState } from "react";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, ShieldBan, XCircle } from "lucide-react";
import {
  useGetAdminPartnerApplicationsQuery,
  useReviewPartnerApplicationMutation,
  useRevokePartnerAccessMutation,
} from "@/lib/api";
import { BookingListSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function AdminPartnersManager() {
  const { data, isLoading, isError, refetch } =
    useGetAdminPartnerApplicationsQuery();
  const [reviewApp] = useReviewPartnerApplicationMutation();
  const [revokeAccess] = useRevokePartnerAccessMutation();
  const [filter, setFilter] = useState("ALL");

  const apps = data?.applications || [];
  const filtered = apps.filter((a) =>
    filter === "ALL" ? true : a.status === filter
  );

  const handleReview = async (app, status) => {
    let rejectionReason = "";
    if (status === "rejected") {
      rejectionReason =
        window.prompt(`Reason for rejecting ${app.businessName}:`) || "";
    }
    try {
      const res = await reviewApp({ id: app._id, status, rejectionReason }).unwrap();
      toast.success(
        res?.message ||
          (status === "approved"
            ? `${app.businessName} approved!`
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

  return (
    <div className="space-y-4">
      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-red-900">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            Could not load partner applications from the server.
          </span>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Approve hotel partner onboarding requests to unlock their dedicated{" "}
          <code>/partner</code> portal.
        </p>
        <div className="flex gap-2">
          {["ALL", "pending", "approved", "rejected"].map((f) => (
            <Button
              key={f}
              size="sm"
              variant={filter === f ? "default" : "outline"}
              onClick={() => setFilter(f)}
              className="capitalize"
            >
              {f === "ALL" ? `All (${apps.length})` : f}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <BookingListSkeleton count={3} />
      ) : filtered.length === 0 ? (
        <Card className="p-8 text-center rounded-2xl border-dashed">
          <p className="text-muted-foreground">
            No partner applications in this view.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => (
            <Card key={app._id} className="rounded-2xl shadow-sm">
              <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-base break-words">
                      {app.businessName}
                    </span>
                    <Badge
                      variant="outline"
                      className={
                        app.status === "approved"
                          ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                          : app.status === "pending"
                          ? "bg-amber-100 text-amber-800 border-amber-200"
                          : "bg-red-100 text-red-800 border-red-200"
                      }
                    >
                      {app.status}
                    </Badge>
                    <Badge variant="secondary" className="text-[11px]">
                      {app.propertyCount || 1} propert
                      {(app.propertyCount || 1) === 1 ? "y" : "ies"}
                    </Badge>
                  </div>
                  <p className="text-sm text-neutral-700">
                    Applicant: <strong>{app.applicantName}</strong> (
                    {app.applicantEmail})
                  </p>
                  <p className="text-xs text-muted-foreground break-words">
                    {app.city}
                    {app.country ? `, ${app.country}` : ""} • Email:{" "}
                    {app.contactEmail} • Phone: {app.contactPhone} • WhatsApp:{" "}
                    <span className="font-mono">{app.whatsappNumber}</span>
                  </p>
                  {app.notes && (
                    <p className="text-xs text-neutral-600 italic">
                      &ldquo;{app.notes}&rdquo;
                    </p>
                  )}
                  {app.rejectionReason && (
                    <p className="text-xs text-red-600">
                      Note: {app.rejectionReason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {app.status !== "approved" && (
                    <Button
                      size="sm"
                      onClick={() => handleReview(app, "approved")}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve Partner
                    </Button>
                  )}
                  {app.status === "pending" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReview(app, "rejected")}
                      className="text-red-600 border-red-200 hover:bg-red-50 gap-1"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </Button>
                  )}
                  {app.status === "approved" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleRevoke(app)}
                      className="text-red-600 border-red-200 hover:bg-red-50 gap-1"
                    >
                      <ShieldBan className="h-3.5 w-3.5" /> Revoke Access
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
