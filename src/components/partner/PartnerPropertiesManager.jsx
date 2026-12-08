import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import {
  BedDouble,
  Edit3,
  Eye,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
} from "lucide-react";
import {
  useDeletePartnerHotelMutation,
  useTogglePartnerHotelListingMutation,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import CreateHotelForm from "@/components/hotels/hotel-form/CreateHotelForm";
import PartnerRoomSetupDialog from "@/components/partner/PartnerRoomSetupDialog";
import {
  FilamentBadge,
  FilamentTable,
} from "@/components/portal/FilamentTable";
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

const APPROVAL_META = {
  approved: { tone: "success", label: "Approved & Live" },
  pending: { tone: "warning", label: "Pending Verification" },
  rejected: { tone: "danger", label: "Changes Requested" },
  suspended: { tone: "neutral", label: "Suspended" },
};

export default function PartnerPropertiesManager({
  hotels = [],
  isLoading,
  onOpenCreate,
}) {
  const { formatPrice } = useCurrency();
  const [editingHotel, setEditingHotel] = useState(null);
  const [editingRoomsHotel, setEditingRoomsHotel] = useState(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [deletePartnerHotel] = useDeletePartnerHotelMutation();
  const [toggleListing] = useTogglePartnerHotelListingMutation();

  const handleDeleteHotel = async (id, name) => {
    try {
      await deletePartnerHotel(id).unwrap();
      toast.success(`Deleted ${name}`);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete hotel");
    }
  };

  const handleToggleListing = async (hotel) => {
    try {
      const next = hotel.isListed === false;
      await toggleListing({ id: hotel._id, isListed: next }).unwrap();
      toast.success(
        next
          ? `${hotel.name} is now visible to guests`
          : `${hotel.name} paused from public search`
      );
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update visibility");
    }
  };

  const counts = hotels.reduce(
    (acc, h) => {
      const st = h.approvalStatus || "approved";
      acc[st] = (acc[st] || 0) + 1;
      if (h.isListed === false) acc.paused += 1;
      return acc;
    },
    { approved: 0, pending: 0, rejected: 0, paused: 0 }
  );

  const normalizedSearch = search.trim().toLowerCase();
  const filteredHotels = hotels.filter((h) => {
    if (statusFilter === "paused") {
      if (h.isListed !== false) return false;
    } else if (statusFilter !== "ALL") {
      if ((h.approvalStatus || "approved") !== statusFilter) return false;
    }
    if (!normalizedSearch) return true;
    return [h.name, h.location, h.whatsappNumber]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(normalizedSearch);
  });

  const tabs = [
    { id: "ALL", label: "All", count: hotels.length },
    { id: "approved", label: "Live", count: counts.approved, tone: "success" },
    { id: "pending", label: "Pending", count: counts.pending, tone: "warning" },
    { id: "rejected", label: "Needs Revision", count: counts.rejected, tone: "danger" },
    { id: "paused", label: "Paused", count: counts.paused },
  ];

  const columns = [
    { key: "property", label: "Property" },
    { key: "pricing", label: "Rate & Rooms" },
    { key: "status", label: "Verification & Visibility" },
    { key: "contact", label: "Internal Contact" },
    { key: "actions", label: "Actions", align: "right" },
  ];

  return (
    <>
      <FilamentTable
        title="My Properties"
        description="Submitting a new property or editing property details sends it for StayLux Admin verification. Room availability updates apply immediately."
        tabs={tabs}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search property or city..."
        headerActions={
          <Button
            size="sm"
            onClick={onOpenCreate}
            className="h-9 rounded-lg bg-[#081513] hover:bg-[#102924] text-white gap-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5 text-emerald-400" />
            Add Property
          </Button>
        }
        columns={columns}
        rows={filteredHotels}
        isLoading={isLoading}
        emptyTitle={
          hotels.length === 0 ? "No properties listed yet" : "No properties found"
        }
        emptyDescription={
          hotels.length === 0
            ? "Add your first hotel with room categories and photos. Once verified by StayLux Admin, guests can book immediately."
            : "Try adjusting your search or filter tab."
        }
        emptyAction={
          hotels.length === 0 ? (
            <Button
              size="sm"
              onClick={onOpenCreate}
              className="bg-[#081513] hover:bg-[#102924] text-white gap-1.5"
            >
              <Plus className="h-4 w-4 text-emerald-400" />
              Create Your First Property
            </Button>
          ) : null
        }
        renderRow={(hotel) => {
          const stMeta =
            APPROVAL_META[hotel.approvalStatus || "approved"] ||
            APPROVAL_META.approved;
          const totalRoomsCount = (hotel.roomTypes || []).reduce(
            (sum, rt) => sum + (Number(rt.totalRooms) || 0),
            0
          );

          return (
            <>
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
                    {hotel.approvalStatus === "rejected" &&
                      hotel.rejectionReason && (
                        <p className="text-[11px] text-red-600 mt-0.5 line-clamp-2">
                          Admin Note: {hotel.rejectionReason}
                        </p>
                      )}
                  </div>
                </div>
              </td>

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
                    ? `${hotel.roomTypes?.length || 0} named room${
                        (hotel.roomTypes?.length || 0) === 1 ? "" : "s"
                      } (no categories)`
                    : `${hotel.roomTypes?.length || 0} categories · ${totalRoomsCount} rooms`}
                </p>
              </td>

              <td className="px-4 py-3.5 whitespace-nowrap">
                <div className="flex flex-col items-start gap-1">
                  <FilamentBadge tone={stMeta.tone}>{stMeta.label}</FilamentBadge>
                  {hotel.pendingRoomChanges?.status === "pending" && (
                    <FilamentBadge tone="info">
                      Room Edit Pending Approval
                    </FilamentBadge>
                  )}
                  {hotel.pendingRoomChanges?.status === "rejected" && (
                    <FilamentBadge tone="danger">
                      Room Edit Needs Revision
                    </FilamentBadge>
                  )}
                  {hotel.isListed === false && (
                    <FilamentBadge tone="neutral">Paused by You</FilamentBadge>
                  )}
                </div>
              </td>

              <td className="px-4 py-3.5 min-w-[160px]">
                <p className="text-neutral-800 font-mono text-[11px]">
                  {hotel.whatsappNumber || hotel.contactPhone || "Not set"}
                </p>
                {hotel.contactEmail && (
                  <p className="text-[11px] text-neutral-500 truncate max-w-[180px]">
                    {hotel.contactEmail}
                  </p>
                )}
              </td>

              <td className="px-4 py-3.5 text-right whitespace-nowrap">
                <div className="inline-flex items-center justify-end gap-1.5">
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
                    variant="outline"
                    onClick={() => setEditingRoomsHotel(hotel)}
                    className="h-7 px-2.5 text-[11px] rounded-md gap-1 border-amber-200 bg-amber-50/50 text-amber-950 hover:bg-amber-100/70"
                    title="Edit Room Categories or Named Rooms (Admin Approval)"
                  >
                    <BedDouble className="h-3 w-3 text-amber-700" />
                    Rooms
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingHotel(hotel)}
                    className="h-7 px-2.5 text-[11px] rounded-md gap-1"
                  >
                    <Edit3 className="h-3 w-3" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleToggleListing(hotel)}
                    className="h-7 px-2.5 text-[11px] rounded-md gap-1"
                  >
                    {hotel.isListed === false ? (
                      <>
                        <PlayCircle className="h-3 w-3 text-emerald-600" />
                        Resume
                        <PartnerRoomSetupDialog
        open={Boolean(editingRoomsHotel)}
        onOpenChange={(open) => !open && setEditingRoomsHotel(null)}
        hotel={editingRoomsHotel}
      />
    </>
                    ) : (
                      <>
                        <PauseCircle className="h-3 w-3 text-amber-600" />
                        Pause
                        <PartnerRoomSetupDialog
        open={Boolean(editingRoomsHotel)}
        onOpenChange={(open) => !open && setEditingRoomsHotel(null)}
        hotel={editingRoomsHotel}
      />
    </>
                    )}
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
                          This permanently removes your property listing.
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
                          Delete Property
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </td>
              <PartnerRoomSetupDialog
        open={Boolean(editingRoomsHotel)}
        onOpenChange={(open) => !open && setEditingRoomsHotel(null)}
        hotel={editingRoomsHotel}
      />
    </>
          );
        }}
      />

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
              mode="partner"
              initialData={editingHotel}
              onSuccess={() => setEditingHotel(null)}
            />
          )}
        </DialogContent>
      </Dialog>
      <PartnerRoomSetupDialog
        open={Boolean(editingRoomsHotel)}
        onOpenChange={(open) => !open && setEditingRoomsHotel(null)}
        hotel={editingRoomsHotel}
      />
    </>
  );
}
