import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import {
  Building2,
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
import { CardsGridSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

const APPROVAL_BADGE = {
  approved: {
    label: "Approved & Live",
    className: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  pending: {
    label: "Pending Admin Approval",
    className: "bg-amber-100 text-amber-800 border-amber-200",
  },
  rejected: {
    label: "Changes Requested",
    className: "bg-red-100 text-red-800 border-red-200",
  },
  suspended: {
    label: "Suspended",
    className: "bg-neutral-200 text-neutral-800 border-neutral-300",
  },
};

export default function PartnerPropertiesManager({
  hotels = [],
  isLoading,
  onOpenCreate,
}) {
  const { formatPrice } = useCurrency();
  const [editingHotel, setEditingHotel] = useState(null);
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

  if (isLoading) {
    return <CardsGridSkeleton count={4} columns={2} />;
  }

  if (hotels.length === 0) {
    return (
      <Card className="p-10 text-center rounded-2xl border-dashed space-y-3">
        <Building2 className="h-10 w-10 text-amber-600 mx-auto" />
        <h2 className="text-lg font-bold">No properties listed yet</h2>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Add your first hotel with its WhatsApp reservation number and room
          categories. Once approved by Admin, guests can book immediately.
        </p>
        <Button onClick={onOpenCreate} className="gap-1.5">
          <Plus className="h-4 w-4" /> Create Your First Property
        </Button>
      </Card>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {hotels.map((hotel) => {
          const statusInfo =
            APPROVAL_BADGE[hotel.approvalStatus || "approved"] ||
            APPROVAL_BADGE.approved;
          const totalRoomsCount = (hotel.roomTypes || []).reduce(
            (sum, rt) => sum + (Number(rt.totalRooms) || 0),
            0
          );

          return (
            <Card
              key={hotel._id}
              className="rounded-2xl overflow-hidden shadow-sm"
            >
              <CardContent className="p-4 flex gap-4 items-start">
                <img
                  src={hotel.image}
                  alt={hotel.name}
                  className="w-24 h-24 rounded-xl object-cover shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-base truncate">
                      {hotel.name}
                    </h3>
                    <Badge
                      variant="outline"
                      className={`text-[10px] ${statusInfo.className}`}
                    >
                      {statusInfo.label}
                    </Badge>
                    {hotel.isListed === false && (
                      <Badge variant="secondary" className="text-[10px]">
                        Paused
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {hotel.location}
                  </p>
                  <p className="text-sm font-semibold">
                    From {formatPrice(hotel.price)} / night •{" "}
                    {hotel.roomTypes?.length || 0} categories ({totalRoomsCount}{" "}
                    rooms)
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    WhatsApp:{" "}
                    <span className="font-mono">
                      {hotel.whatsappNumber || "Not set"}
                    </span>
                  </p>
                  {hotel.approvalStatus === "rejected" &&
                    hotel.rejectionReason && (
                      <p className="text-xs text-red-600 bg-red-50 rounded-lg px-2.5 py-1.5">
                        Admin Note: {hotel.rejectionReason}
                      </p>
                    )}
                </div>

                <div className="flex flex-col gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    asChild
                    className="gap-1 justify-start"
                  >
                    <Link to={`/hotels/${hotel._id}`}>
                      <Eye className="h-3.5 w-3.5" /> Preview
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingHotel(hotel)}
                    className="gap-1 justify-start"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleToggleListing(hotel)}
                    className="gap-1 justify-start"
                  >
                    {hotel.isListed === false ? (
                      <>
                        <PlayCircle className="h-3.5 w-3.5 text-emerald-600" />
                        Resume
                      </>
                    ) : (
                      <>
                        <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
                        Pause
                      </>
                    )}
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        size="sm"
                        variant="destructive"
                        className="gap-1 justify-start"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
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
                        >
                          Delete Property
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
    </>
  );
}
