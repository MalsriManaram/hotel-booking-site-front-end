import { useState } from "react";
import {
  Building2,
  CalendarCheck2,
  DollarSign,
  Landmark,
  Plus,
} from "lucide-react";
import {
  useGetPartnerHotelsQuery,
  useGetPartnerStatsQuery,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { KpiRowSkeleton } from "@/components/common/skeletons";
import CreateHotelForm from "@/components/hotels/hotel-form/CreateHotelForm";
import PartnerPropertiesManager from "@/components/partner/PartnerPropertiesManager";
import PartnerInventoryManager from "@/components/partner/inventory/PartnerInventoryManager";
import PartnerBookingsManager from "@/components/partner/PartnerBookingsManager";
import PartnerFinanceManager from "@/components/partner/PartnerFinanceManager";
import PartnerOffersManager from "@/components/partner/PartnerOffersManager";
import PartnerReviewsManager from "@/components/partner/PartnerReviewsManager";
import PartnerAccountSettings from "@/components/partner/PartnerAccountSettings";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const PartnerDashboardPage = () => {
  const { formatPrice } = useCurrency();
  const [activeTab, setActiveTab] = useState("properties");
  const [creatingHotel, setCreatingHotel] = useState(false);

  const { data: stats, isLoading: loadingStats } = useGetPartnerStatsQuery();
  const { data: myHotels = [], isLoading: loadingHotels } =
    useGetPartnerHotelsQuery();

  const tabs = [
    { id: "properties", label: `My Properties (${myHotels.length})` },
    { id: "availability", label: "Room Availability" },
    { id: "bookings", label: "Reservations (Read-Only)" },
    { id: "finance", label: "Net Payouts" },
    { id: "offers", label: "Hotel Offers" },
    { id: "reviews", label: "Guest Reviews" },
    { id: "account", label: "Account & Offboarding" },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 md:px-8 py-8 min-h-screen space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold">
            Hotel Partner Control Center
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage your property details, room categories, manual &amp;
            automatic room availability, and track net payouts after website
            commission.
          </p>
        </div>

        <Button
          onClick={() => setCreatingHotel(true)}
          className="gap-1.5 bg-neutral-950 hover:bg-neutral-800 text-white shrink-0"
        >
          <Plus className="h-4 w-4" /> Add New Property
        </Button>
      </div>

      {loadingStats ? (
        <KpiRowSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="rounded-2xl">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold">
                  Your Net Payout Earnings
                </p>
                <p className="text-2xl font-bold mt-1 text-emerald-700">
                  {formatPrice(stats?.netEarnings || 0)}
                </p>
                <p className="text-xs text-muted-foreground">
                  Gross: {formatPrice(stats?.grossRevenue || 0)}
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
                  Payable Net Payouts
                </p>
                <p className="text-2xl font-bold mt-1">
                  {formatPrice(stats?.payoutPayable || 0)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {stats?.payoutOverdue > 0 ? (
                    <span className="text-red-600 font-semibold">
                      Overdue: {formatPrice(stats.payoutOverdue)}
                    </span>
                  ) : (
                    <>Paid: {formatPrice(stats?.payoutPaid || 0)}</>
                  )}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-purple-100 text-purple-700">
                <Landmark className="h-6 w-6" />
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
                  {stats?.pendingConfirmCount || 0} pending Admin verification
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
      )}

      <div className="flex flex-wrap gap-2 border-b pb-3">
        {tabs.map((tab) => (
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

      {activeTab === "properties" && (
        <PartnerPropertiesManager
          hotels={myHotels}
          isLoading={loadingHotels}
          onOpenCreate={() => setCreatingHotel(true)}
        />
      )}
      {activeTab === "availability" && (
        <PartnerInventoryManager hotels={myHotels} />
      )}
      {activeTab === "bookings" && <PartnerBookingsManager />}
      {activeTab === "finance" && <PartnerFinanceManager />}
      {activeTab === "offers" && <PartnerOffersManager hotels={myHotels} />}
      {activeTab === "reviews" && <PartnerReviewsManager />}
      {activeTab === "account" && <PartnerAccountSettings />}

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
    </main>
  );
};

export default PartnerDashboardPage;
