import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  ShieldBan,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  useGetAdminAllHotelsQuery,
  useDeleteHotelMutation,
  useUpdateHotelApprovalMutation,
  useUpdateHotelMutation,
  useGetAdminPartnerUsersQuery,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import CreateHotelForm from "@/components/hotels/hotel-form/CreateHotelForm";
import { CardsGridSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function AdminHotelsManager() {
  const [creatingHotel, setCreatingHotel] = useState(false);
  const [hotelFilter, setHotelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [editingHotel, setEditingHotel] = useState(null);

  const { formatPrice } = useCurrency();
  const [deleteHotel] = useDeleteHotelMutation();
  const [updateApproval] = useUpdateHotelApprovalMutation();
  const [updateHotel] = useUpdateHotelMutation();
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

  const handleAssignPartner = async (hotel, nextOwnerId) => {
    const ownerValue = nextOwnerId === "__unassigned__" ? null : nextOwnerId;
    try {
      await updateHotel({ id: hotel._id, ownerId: ownerValue }).unwrap();
      const target = ownerValue ? partnerById.get(ownerValue) : null;
      toast.success(
        target
          ? `Assigned "${hotel.name}" to ${target.name}`
          : `Unassigned partner from "${hotel.name}"`
      );
    } catch (err) {
      toast.error(err?.data?.message || "Failed to assign hotel partner");
    }
  };

  const handleApproval = async (hotel, approvalStatus) => {
    let rejectionReason = "";
    if (approvalStatus === "rejected" || approvalStatus === "suspended") {
      rejectionReason =
        window.prompt(
          `Optional reason for marking "${hotel.name}" as ${approvalStatus}:`
        ) || "";
    }
    try {
      await updateApproval({
        id: hotel._id,
        approvalStatus,
        rejectionReason,
      }).unwrap();
      toast.success(`${hotel.name} marked as ${approvalStatus}`);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update hotel status");
    }
  };

  const filteredHotels = hotelList.filter((h) => {
    const matchesText =
      h.name?.toLowerCase().includes(hotelFilter.toLowerCase()) ||
      h.location?.toLowerCase().includes(hotelFilter.toLowerCase());
    if (!matchesText) return false;
    if (statusFilter === "ALL") return true;
    return (h.approvalStatus || "approved") === statusFilter;
  });

  const pendingCount = hotelList.filter(
    (h) => h.approvalStatus === "pending"
  ).length;

  return (
    <div className="space-y-4">
      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-red-900">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            Could not load properties from the server.
          </span>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <p className="text-sm text-muted-foreground">
          Review partner submissions, approve live listings, or manage platform
          properties.
          {pendingCount > 0 && (
            <span className="ml-2 font-semibold text-amber-700">
              ({pendingCount} awaiting approval)
            </span>
          )}
        </p>
        <Button onClick={() => setCreatingHotel(true)} className="gap-1.5 shrink-0">
          <Plus className="h-4 w-4" /> New Hotel
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={hotelFilter}
          onChange={(e) => setHotelFilter(e.target.value)}
          placeholder="Search hotels by name or destination..."
          className="max-w-sm"
        />
        {["ALL", "pending", "approved", "rejected", "suspended"].map((st) => (
          <Button
            key={st}
            size="sm"
            variant={statusFilter === st ? "default" : "outline"}
            onClick={() => setStatusFilter(st)}
            className="capitalize"
          >
            {st === "ALL" ? "All" : st}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <CardsGridSkeleton count={4} columns={2} />
      ) : filteredHotels.length === 0 ? (
        <Card className="p-8 text-center rounded-2xl border-dashed">
          <p className="text-muted-foreground">
            {hotelFilter.trim()
              ? `No properties matched "${hotelFilter.trim()}".`
              : `No ${statusFilter === "ALL" ? "" : statusFilter} properties found.`}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredHotels.map((hotel) => {
            const st = hotel.approvalStatus || "approved";
            const stColor =
              st === "approved"
                ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                : st === "pending"
                ? "bg-amber-100 text-amber-800 border-amber-200"
                : st === "rejected"
                ? "bg-red-100 text-red-800 border-red-200"
                : "bg-neutral-200 text-neutral-800";

            return (
              <Card key={hotel._id} className="rounded-2xl overflow-hidden bg-white">
                <CardContent className="p-4 flex flex-col sm:flex-row gap-4 items-start">
                  <img
                    src={hotel.image || "/assets/hero/hero.jpg"}
                    alt={hotel.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/assets/hero/hero.jpg";
                    }}
                    className="w-full sm:w-24 h-40 sm:h-24 rounded-xl object-cover shrink-0 bg-neutral-100"
                  />
                  <div className="flex-1 min-w-0 space-y-1 w-full">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="font-bold text-base truncate max-w-full">
                        {hotel.name}
                      </h3>
                      <Badge
                        variant="outline"
                        className={`text-[10px] capitalize ${stColor}`}
                      >
                        {st}
                      </Badge>
                      {hotel.ownerId && (
                        <Badge variant="secondary" className="text-[10px]">
                          Partner
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {hotel.location}
                    </p>
                    <p className="text-sm font-semibold">
                      From {formatPrice(hotel.price)} / night •{" "}
                      {hotel.rating || "New"}★
                    </p>
                    <p className="text-[11px] text-muted-foreground break-words">
                      {hotel.roomTypes?.length || 0} room{" "}
                      {(hotel.roomTypes?.length || 0) === 1
                        ? "category"
                        : "categories"}
                      {hotel.whatsappNumber
                        ? ` • Internal WA: ${hotel.whatsappNumber}`
                        : ""}
                    </p>
                    <div className="pt-1.5 flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-semibold text-neutral-600">
                        Partner:
                      </span>
                      <Select
                        value={hotel.ownerId || "__unassigned__"}
                        onValueChange={(val) => handleAssignPartner(hotel, val)}
                      >
                        <SelectTrigger className="h-7 w-56 text-[11px] bg-white">
                          <SelectValue placeholder="Unassigned (Platform)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__unassigned__">
                            Unassigned (Platform)
                          </SelectItem>
                          {partnerUsers.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name}
                              {p.email
                                ? ` (${p.email})`
                                : p.username
                                ? ` (@${p.username})`
                                : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {st !== "approved" && (
                        <Button
                          size="sm"
                          onClick={() => handleApproval(hotel, "approved")}
                          className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Approve
                        </Button>
                      )}
                      {st === "pending" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleApproval(hotel, "rejected")}
                          className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50 gap-1"
                        >
                          <XCircle className="h-3 w-3" /> Reject
                        </Button>
                      )}
                      {st === "approved" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleApproval(hotel, "suspended")}
                          className="h-7 text-xs text-amber-700 gap-1"
                        >
                          <ShieldBan className="h-3 w-3" /> Suspend
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="flex sm:flex-col gap-2 w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0">
                    <Button size="sm" variant="ghost" asChild className="gap-1 flex-1 sm:flex-none">
                      <Link to={`/hotels/${hotel._id}`}>
                        <Eye className="h-3.5 w-3.5" /> Preview
                      </Link>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingHotel(hotel)}
                      className="gap-1 flex-1 sm:flex-none"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </Button>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="destructive" className="gap-1 flex-1 sm:flex-none">
                          <Trash2 className="h-3.5 w-3.5" /> Delete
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
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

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
    </div>
  );
}
