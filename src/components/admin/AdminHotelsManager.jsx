import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import {
  BedDouble,
  Building2,
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  ShieldBan,
  Trash2,
  UserCheck,
  XCircle,
} from "lucide-react";
import {
  useGetAdminAllHotelsQuery,
  useDeleteHotelMutation,
  useUpdateHotelApprovalMutation,
  useReviewHotelRoomChangesAdminMutation,
  useGetAdminPartnerUsersQuery,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import CreateHotelForm from "@/components/hotels/hotel-form/CreateHotelForm";
import {
  FilamentBadge,
  FilamentTable,
} from "@/components/portal/FilamentTable";
import ActionPromptDialog from "@/components/portal/ActionPromptDialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

const STATUS_TONE = {
  approved: { tone: "success", label: "Approved" },
  pending: { tone: "warning", label: "Pending Review" },
  rejected: { tone: "danger", label: "Rejected" },
  suspended: { tone: "neutral", label: "Suspended" },
};

export default function AdminHotelsManager() {
  const [creatingHotel, setCreatingHotel] = useState(false);
  const [hotelFilter, setHotelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [editingHotel, setEditingHotel] = useState(null);
  const [reviewingRoomsHotel, setReviewingRoomsHotel] = useState(null);
  const [rejectRoomsTarget, setRejectRoomsTarget] = useState(null);
  const [statusPrompt, setStatusPrompt] = useState(null);

  const { formatPrice } = useCurrency();
  const [deleteHotel] = useDeleteHotelMutation();
  const [updateApproval, { isLoading: isUpdatingApproval }] =
    useUpdateHotelApprovalMutation();
  const [reviewRoomChanges, { isLoading: isReviewingRooms }] =
    useReviewHotelRoomChangesAdminMutation();
  const {
    data: hotelsData = [],
    isLoading,
    isError,
    refetch,
  } = useGetAdminAllHotelsQuery();
  const { data: partnerUsersData } = useGetAdminPartnerUsersQuery();
  const partnerUsers = partnerUsersData?.partners || [];
  const partnerById = new Map(partnerUsers.map((p) => [p.id, p]));

  const hotelList = Array.isArray(hotelsData)
    ? hotelsData
    : hotelsData?.hotels || [];

  const handleDeleteHotel = async (id, name) => {
    try {
      await deleteHotel(id).unwrap();
      toast.success(`Deleted ${name}`);
    } catch {
      toast.error("Failed to delete hotel");
    }
  };

  const executeApprovalUpdate = async (hotel, approvalStatus, rejectionReason = "") => {
    try {
      await updateApproval({
        id: hotel._id,
        approvalStatus,
        rejectionReason: rejectionReason.trim(),
      }).unwrap();
      toast.success(`${hotel.name} marked as ${approvalStatus}`);
      setStatusPrompt(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update hotel status");
    }
  };

  const handleApproval = async (hotel, approvalStatus) => {
    if (approvalStatus === "rejected" || approvalStatus === "suspended") {
      setStatusPrompt({ hotel, approvalStatus });
      return;
    }
    await executeApprovalUpdate(hotel, approvalStatus, "");
  };

  const handleReviewRoomChanges = async (
    hotel,
    decision,
    rejectionReason = ""
  ) => {
    try {
      const res = await reviewRoomChanges({
        id: hotel._id,
        decision,
        rejectionReason: rejectionReason.trim(),
      }).unwrap();
      toast.success(
        res?.message ||
          (decision === "approve"
            ? `Approved new rooms for ${hotel.name}`
            : `Rejected room changes for ${hotel.name}`)
      );
      setReviewingRoomsHotel(null);
      setRejectRoomsTarget(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to review room changes");
    }
  };

  const counts = hotelList.reduce(
    (acc, h) => {
      const st = h.approvalStatus || "approved";
      acc[st] = (acc[st] || 0) + 1;
      if (h.pendingRoomChanges?.status === "pending") {
        acc.roomUpdates += 1;
      }
      return acc;
    },
    { pending: 0, approved: 0, rejected: 0, suspended: 0, roomUpdates: 0 }
  );

  const normalizedSearch = hotelFilter.trim().toLowerCase();
  const filteredHotels = hotelList.filter((h) => {
    const partner = h.ownerId ? partnerById.get(h.ownerId) : null;
    if (normalizedSearch) {
      const haystack = [
        h.name,
        h.location,
        partner?.name,
        partner?.email,
        partner?.username,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(normalizedSearch)) return false;
    }
    if (statusFilter === "ALL") return true;
    if (statusFilter === "room_updates") {
      return h.pendingRoomChanges?.status === "pending";
    }
    return (h.approvalStatus || "approved") === statusFilter;
  });

  const tabs = [
    { id: "ALL", label: "All", count: hotelList.length },
    { id: "pending", label: "Pending", count: counts.pending, tone: "warning" },
    {
      id: "room_updates",
      label: "Room Updates",
      count: counts.roomUpdates,
      tone: "info",
    },
    { id: "approved", label: "Approved", count: counts.approved, tone: "success" },
    { id: "rejected", label: "Rejected", count: counts.rejected, tone: "danger" },
    { id: "suspended", label: "Suspended", count: counts.suspended },
  ];

  const columns = [
    { key: "property", label: "Property" },
    { key: "partner", label: "Hotel Partner" },
    { key: "pricing", label: "Rate & Rooms" },
    { key: "status", label: "Status" },
    { key: "actions", label: "Actions", align: "right" },
  ];

  return (
    <>
      <FilamentTable
        title="Listed Properties"
        description="Verify partner hotel submissions and manage catalog listings. Partner ownership is locked per property."
        tabs={tabs}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
        searchValue={hotelFilter}
        onSearchChange={setHotelFilter}
        searchPlaceholder="Search property, city, or partner..."
        headerActions={
          <Button
            size="sm"
            onClick={() => setCreatingHotel(true)}
            className="h-9 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white gap-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5 text-amber-400" />
            New Property
          </Button>
        }
        columns={columns}
        rows={filteredHotels}
        isLoading={isLoading}
        isError={isError}
        errorMessage="Could not load properties from the server."
        onRetry={refetch}
        emptyTitle="No properties found"
        emptyDescription={
          hotelFilter.trim()
            ? `No properties matched "${hotelFilter.trim()}".`
            : "No properties match the selected verification status."
        }
        renderRow={(hotel) => {
          const st = hotel.approvalStatus || "approved";
          const stMeta = STATUS_TONE[st] || STATUS_TONE.approved;
          const partner = hotel.ownerId ? partnerById.get(hotel.ownerId) : null;
          const totalRooms = (hotel.roomTypes || []).reduce(
            (sum, rt) => sum + (Number(rt.totalRooms) || 0),
            0
          );

          return (
            <>
              {/* Property Thumbnail + Name */}
              <td className="px-4 py-3.5 min-w-[230px]">
                <div className="flex items-center gap-3">
                  <img
                    src={hotel.image || "/assets/hero/hero.jpg"}
                    alt={hotel.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/assets/hero/hero.jpg";
                    }}
                    className="h-11 w-14 rounded-lg object-cover bg-neutral-100 border border-neutral-200/80 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-neutral-950 truncate max-w-[220px]">
                      {hotel.name}
                    </p>
                    <p className="text-[11px] text-neutral-500 truncate max-w-[220px]">
                      {hotel.location}
                    </p>
                  </div>
                </div>
              </td>

              {/* Read-Only Assigned Hotel Partner */}
              <td className="px-4 py-3.5 min-w-[190px]">
                {partner ? (
                  <div className="space-y-0.5">
                    <p className="font-medium text-neutral-900 flex items-center gap-1.5">
                      <UserCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate max-w-[170px]">{partner.name}</span>
                    </p>
                    <p className="text-[11px] text-neutral-500 truncate max-w-[190px]">
                      {partner.email || (partner.username ? `@${partner.username}` : "Partner Account")}
                    </p>
                  </div>
                ) : hotel.ownerId ? (
                  <FilamentBadge tone="info" icon={UserCheck}>
                    Assigned Partner
                  </FilamentBadge>
                ) : (
                  <FilamentBadge tone="neutral" icon={Building2}>
                    Platform Managed
                  </FilamentBadge>
                )}
              </td>

              {/* Rate & Rooms */}
              <td className="px-4 py-3.5 whitespace-nowrap">
                <p className="font-semibold text-neutral-950 tabular-nums">
                  {formatPrice(hotel.price || 0)}
                  <span className="text-[11px] font-normal text-neutral-500">
                    {" "}
                    / night
                  </span>
                </p>
                <p className="text-[11px] text-neutral-500 tabular-nums">
                  {hotel.roomOrganizationMode === "rooms_only"
                    ? `${hotel.roomTypes?.length || 0} named rooms`
                    : `${hotel.roomTypes?.length || 0} categories · ${totalRooms} rooms`}
                  {hotel.rating ? ` · ${hotel.rating}★` : ""}
                </p>
              </td>

              {/* Status */}
              <td className="px-4 py-3.5 whitespace-nowrap">
                <div className="flex flex-col items-start gap-1">
                  <FilamentBadge tone={stMeta.tone}>{stMeta.label}</FilamentBadge>
                  {hotel.pendingRoomChanges?.status === "pending" && (
                    <FilamentBadge tone="info" icon={BedDouble}>
                      Room Update Pending
                    </FilamentBadge>
                  )}
                  {hotel.isListed === false && (
                    <FilamentBadge tone="neutral">Hidden by Partner</FilamentBadge>
                  )}
                </div>
              </td>

              {/* Actions */}
              <td className="px-4 py-3.5 text-right whitespace-nowrap">
                <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                  {hotel.pendingRoomChanges?.status === "pending" && (
                    <Button
                      size="sm"
                      onClick={() => setReviewingRoomsHotel(hotel)}
                      className="h-7 px-2.5 text-[11px] rounded-md bg-sky-600 hover:bg-sky-700 text-white gap-1"
                    >
                      <BedDouble className="h-3 w-3" />
                      Review Rooms
                    </Button>
                  )}
                  {st !== "approved" && (
                    <Button
                      size="sm"
                      onClick={() => handleApproval(hotel, "approved")}
                      className="h-7 px-2.5 text-[11px] rounded-md bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Approve
                    </Button>
                  )}
                  {st === "pending" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleApproval(hotel, "rejected")}
                      className="h-7 px-2.5 text-[11px] rounded-md text-red-600 border-red-200 hover:bg-red-50 gap-1"
                    >
                      <XCircle className="h-3 w-3" />
                      Reject
                    </Button>
                  )}
                  {st === "approved" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleApproval(hotel, "suspended")}
                      className="h-7 px-2 text-[11px] rounded-md text-amber-700 border-amber-200 hover:bg-amber-50 gap-1"
                      title="Suspend listing"
                    >
                      <ShieldBan className="h-3 w-3" />
                      Suspend
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    asChild
                    className="h-7 w-7 p-0 rounded-md text-neutral-600 hover:text-neutral-950"
                    title="Preview listing"
                  >
                    <Link to={`/hotels/${hotel._id}`}>
                      <Eye className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditingHotel(hotel)}
                    className="h-7 w-7 p-0 rounded-md text-neutral-600 hover:text-neutral-950"
                    title="Edit property"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 rounded-md text-red-600 hover:bg-red-50 hover:text-red-700"
                        title="Delete property"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete {hotel.name}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This permanently removes the hotel listing and its AI
                          search vector.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() =>
                            handleDeleteHotel(hotel._id, hotel.name)
                          }
                          className="bg-red-600 hover:bg-red-700 text-white"
                        >
                          Delete Hotel
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </td>
            </>
          );
        }}
      />

      <Dialog open={creatingHotel} onOpenChange={setCreatingHotel}>
        <DialogContent className="max-w-4xl w-11/12 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Property</DialogTitle>
          </DialogHeader>
          {creatingHotel && (
            <CreateHotelForm onSuccess={() => setCreatingHotel(false)} />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(editingHotel)}
        onOpenChange={(open) => !open && setEditingHotel(null)}
      >
        <DialogContent className="max-w-4xl w-11/12 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Property — {editingHotel?.name}</DialogTitle>
          </DialogHeader>
          {editingHotel && (
            <CreateHotelForm
              initialData={editingHotel}
              onSuccess={() => setEditingHotel(null)}
            />
          )}
        </DialogContent>
      </Dialog>
      {/* Side-by-Side Review Modal for Partner Room & Category Changes */}
      <Dialog
        open={Boolean(reviewingRoomsHotel)}
        onOpenChange={(open) => !open && setReviewingRoomsHotel(null)}
      >
        <DialogContent className="max-w-4xl w-11/12 max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BedDouble className="h-5 w-5 text-sky-600" />
              Review Room &amp; Category Changes — {reviewingRoomsHotel?.name}
            </DialogTitle>
          </DialogHeader>

          {reviewingRoomsHotel && (
            <div className="space-y-4">
              {reviewingRoomsHotel.pendingRoomChanges?.note && (
                <div className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-950">
                  <strong>Partner Note:</strong>{" "}
                  {reviewingRoomsHotel.pendingRoomChanges.note}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Current Approved Rooms */}
                <div className="rounded-xl border bg-neutral-50/70 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                      Current Live Setup
                    </h4>
                    <FilamentBadge tone="neutral">
                      {reviewingRoomsHotel.roomOrganizationMode === "rooms_only"
                        ? "Rooms Only"
                        : "Room Categories"}
                    </FilamentBadge>
                  </div>
                  <div className="space-y-2">
                    {(reviewingRoomsHotel.roomTypes || []).map((rt, idx) => (
                      <div
                        key={rt.roomKey || idx}
                        className="rounded-lg border bg-white p-2.5 text-xs space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-neutral-900">
                            {rt.name}
                          </span>
                          <span className="font-bold text-neutral-950 tabular-nums">
                            {formatPrice(rt.price)}/night
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-500">
                          {reviewingRoomsHotel.roomOrganizationMode !==
                            "rooms_only" &&
                          (rt.categoryLabel || rt.type)
                            ? `Category: ${rt.categoryLabel || rt.type} · `
                            : ""}
                          {rt.totalRooms} unit{rt.totalRooms === 1 ? "" : "s"} ·{" "}
                          {rt.capacityAdults}A / {rt.capacityChildren}C
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Requested New Rooms */}
                <div className="rounded-xl border-2 border-sky-200 bg-sky-50/40 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-sky-800">
                      Proposed New Setup
                    </h4>
                    <FilamentBadge tone="info">
                      {reviewingRoomsHotel.pendingRoomChanges
                        ?.roomOrganizationMode === "rooms_only"
                        ? "Rooms Only"
                        : "Room Categories"}
                    </FilamentBadge>
                  </div>
                  <div className="space-y-2">
                    {(
                      reviewingRoomsHotel.pendingRoomChanges?.roomTypes || []
                    ).map((rt, idx) => (
                      <div
                        key={rt.roomKey || idx}
                        className="rounded-lg border border-sky-200 bg-white p-2.5 text-xs space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-neutral-950">
                            {rt.name}
                          </span>
                          <span className="font-bold text-emerald-700 tabular-nums">
                            {formatPrice(rt.price)}/night
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-600">
                          {reviewingRoomsHotel.pendingRoomChanges
                            ?.roomOrganizationMode !== "rooms_only" &&
                          (rt.categoryLabel || rt.type)
                            ? `Category: ${rt.categoryLabel || rt.type} · `
                            : ""}
                          {rt.totalRooms} unit{rt.totalRooms === 1 ? "" : "s"} ·{" "}
                          {rt.capacityAdults}A / {rt.capacityChildren}C
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isReviewingRooms}
                  onClick={() => setRejectRoomsTarget(reviewingRoomsHotel)}
                  className="text-red-600 border-red-200 hover:bg-red-50 gap-1.5"
                >
                  <XCircle className="h-4 w-4" />
                  Reject &amp; Request Revision
                </Button>
                <Button
                  type="button"
                  disabled={isReviewingRooms}
                  onClick={() =>
                    handleReviewRoomChanges(reviewingRoomsHotel, "approve")
                  }
                  className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isReviewingRooms
                    ? "Publishing..."
                    : "Approve & Publish Live"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ActionPromptDialog
        open={Boolean(rejectRoomsTarget)}
        onOpenChange={(open) => !open && setRejectRoomsTarget(null)}
        title={`Reject Room Changes — ${rejectRoomsTarget?.name || ""}`}
        description="Send feedback to the hotel partner explaining why their room/category update needs revision. Their current approved rooms remain live."
        tone="danger"
        inputType="textarea"
        inputLabel="Revision Reason (shown to Hotel Partner)"
        inputPlaceholder="e.g. Please clarify room capacities and verify nightly rates."
        initialValue=""
        required
        confirmLabel="Reject Room Update"
        isSubmitting={isReviewingRooms}
        onConfirm={(reason) =>
          handleReviewRoomChanges(rejectRoomsTarget, "reject", reason)
        }
      />

      <ActionPromptDialog
        open={Boolean(statusPrompt)}
        onOpenChange={(open) => !open && setStatusPrompt(null)}
        title={
          statusPrompt?.approvalStatus === "suspended"
            ? `Suspend "${statusPrompt?.hotel?.name || ""}"?`
            : `Reject "${statusPrompt?.hotel?.name || ""}"?`
        }
        description={
          statusPrompt?.approvalStatus === "suspended"
            ? "Suspending hides this property from public guest search immediately until re-approved."
            : "The hotel partner will see your feedback and can revise and re-submit their listing."
        }
        tone={statusPrompt?.approvalStatus === "suspended" ? "warning" : "danger"}
        inputType="textarea"
        inputLabel="Reason / Feedback for Hotel Partner (Optional)"
        inputPlaceholder="e.g. Please upload clearer room photos and verify check-in policies..."
        initialValue=""
        required={false}
        confirmLabel={
          statusPrompt?.approvalStatus === "suspended"
            ? "Suspend Property"
            : "Reject Listing"
        }
        isSubmitting={isUpdatingApproval}
        onConfirm={(reason) =>
          executeApprovalUpdate(
            statusPrompt.hotel,
            statusPrompt.approvalStatus,
            reason
          )
        }
      />
    </>
  );
}
