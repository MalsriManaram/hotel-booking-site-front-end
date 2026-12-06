import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import {
  Building2,
  CalendarCheck2,
  DollarSign,
  Edit3,
  Eye,
  PauseCircle,
  Percent,
  PlayCircle,
  Plus,
  Trash2,
} from "lucide-react";
import {
  useGetPartnerHotelsQuery,
  useGetPartnerStatsQuery,
  useDeletePartnerHotelMutation,
  useTogglePartnerHotelListingMutation,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import CreateHotelForm from "@/components/CreateHotelForm";
import PartnerInventoryManager from "@/components/partner/PartnerInventoryManager";
import PartnerBookingsManager from "@/components/partner/PartnerBookingsManager";
import PartnerFinanceManager from "@/components/partner/PartnerFinanceManager";
import PartnerOffersManager from "@/components/partner/PartnerOffersManager";
import PartnerReviewsManager from "@/components/partner/PartnerReviewsManager";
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

const PartnerDashboardPage = () => {
  const { formatPrice } = useCurrency();
  const [activeTab, setActiveTab] = useState("properties");
  const [creatingHotel, setCreatingHotel] = useState(false);
  const [editingHotel, setEditingHotel] = useState(null);

  const { data: stats } = useGetPartnerStatsQuery();
  const { data: myHotels = [], isLoading: loadingHotels } =
    useGetPartnerHotelsQuery();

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

  return (
    <main className="max-w-7xl mx-auto px-4 md:px-8 py-8 min-h-screen space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold">
            Hotel Partner Control Center
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage your properties, room availability, direct WhatsApp
            reservations, offers, and platform commission statements.
          </p>
        </div>

        <Button
          onClick={() => setCreatingHotel(true)}
          className="gap-1.5 bg-neutral-950 hover:bg-neutral-800 text-white shrink-0"
        >
          <Plus className="h-4 w-4" /> Add New Property
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-2xl">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-semibold">
                Gross Booking Revenue
              </p>
              <p className="text-2xl font-bold mt-1">
                {formatPrice(stats?.grossRevenue || 0)}
              </p>
              <p className="text-xs text-muted-foreground">
                Net: {formatPrice(stats?.netEarnings || 0)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700">
              <DollarSign className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-semibold">
                Platform Commission Due
              </p>
              <p className="text-2xl font-bold mt-1">
                {formatPrice(stats?.commissionDue || 0)}
              </p>
              <p className="text-xs text-muted-foreground">
                Paid: {formatPrice(stats?.commissionPaid || 0)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-purple-100 text-purple-700">
              <Percent className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-semibold">
                Reservations
              </p>
              <p className="text-2xl font-bold mt-1">
                {stats?.totalBookings ?? 0}
              </p>
              <p className="text-xs text-muted-foreground">
                {stats?.pendingConfirmCount || 0} pending WhatsApp confirm
              </p>
            </div>
            <div className="p-3 rounded-xl bg-amber-100 text-amber-700">
              <CalendarCheck2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-semibold">
                My Properties
              </p>
              <p className="text-2xl font-bold mt-1">
                {stats?.hotelsCount ?? myHotels.length}
              </p>
              <p className="text-xs text-muted-foreground">
                {stats?.totalRooms ?? 0} total rooms across categories
              </p>
            </div>
            <div className="p-3 rounded-xl bg-blue-100 text-blue-700">
              <Building2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b pb-3">
        {[
          { id: "properties", label: `My Properties (${myHotels.length})` },
          { id: "availability", label: "Room Availability" },
          { id: "bookings", label: "Reservations" },
          { id: "finance", label: "Earnings & Commission" },
          { id: "offers", label: "Hotel Offers" },
          { id: "reviews", label: "Guest Reviews" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === tab.id
                ? "bg-black text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: My Properties */}
      {activeTab === "properties" && (
        <div className="space-y-4">
          {loadingHotels ? (
            <p className="text-sm text-muted-foreground">
              Loading your properties...
            </p>
          ) : myHotels.length === 0 ? (
            <Card className="p-10 text-center rounded-2xl border-dashed space-y-3">
              <Building2 className="h-10 w-10 text-amber-600 mx-auto" />
              <h2 className="text-lg font-bold">No properties listed yet</h2>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Add your first hotel with its WhatsApp reservation number and
                room categories. Once approved by Admin, guests can book
                immediately.
              </p>
              <Button onClick={() => setCreatingHotel(true)} className="gap-1.5">
                <Plus className="h-4 w-4" /> Create Your First Property
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myHotels.map((hotel) => {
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
                          {hotel.roomTypes?.length || 0} categories (
                          {totalRoomsCount} rooms)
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
                              <AlertDialogTitle>
                                Delete {hotel.name}?
                              </AlertDialogTitle>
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
          )}
        </div>
      )}

      {/* TAB 2: Room Inventory & Manual Blocks */}
      {activeTab === "availability" && (
        <PartnerInventoryManager hotels={myHotels} />
      )}

      {/* TAB 3: Direct Hotel Reservations */}
      {activeTab === "bookings" && <PartnerBookingsManager />}

      {/* TAB 4: Earnings & Commission Statement */}
      {activeTab === "finance" && <PartnerFinanceManager />}

      {/* TAB 5: Hotel-Specific Offers & Promo Codes */}
      {activeTab === "offers" && <PartnerOffersManager hotels={myHotels} />}

      {/* TAB 6: Guest Reviews & Management Replies */}
      {activeTab === "reviews" && <PartnerReviewsManager />}

      {/* Create Property Modal */}
      <Dialog open={creatingHotel} onOpenChange={setCreatingHotel}>
        <DialogContent className="max-w-4xl w-11/12 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Hotel Property</DialogTitle>
          </DialogHeader>
          {creatingHotel && (
            <CreateHotelForm
              mode="partner"
              onSuccess={() => setCreatingHotel(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Property Modal */}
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
    </main>
  );
};

export default PartnerDashboardPage;
