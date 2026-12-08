import { useState } from "react";
import {
  AlertTriangle,
  Building2,
  CalendarCheck2,
  CalendarRange,
  KeyRound,
  Landmark,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Star,
  Tag,
  UserCog,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  useGetPartnerHotelsQuery,
  useGetPartnerStatsQuery,
  useGetPartnerBookingsQuery,
  useGetMyPartnerProfileQuery,
} from "@/lib/api";
import PortalShell from "@/components/portal/PortalShell";
import PartnerOverviewPanel from "@/components/partner/PartnerOverviewPanel";
import CreateHotelForm from "@/components/hotels/hotel-form/CreateHotelForm";
import PartnerPropertiesManager from "@/components/partner/PartnerPropertiesManager";
import PartnerInventoryManager from "@/components/partner/inventory/PartnerInventoryManager";
import PartnerBookingsManager from "@/components/partner/PartnerBookingsManager";
import PartnerFinanceManager from "@/components/partner/PartnerFinanceManager";
import PartnerOffersManager from "@/components/partner/PartnerOffersManager";
import PartnerReviewsManager from "@/components/partner/PartnerReviewsManager";
import PartnerAccountSettings from "@/components/partner/PartnerAccountSettings";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const SECTION_META = {
  overview: {
    title: "Property Operations Overview",
    subtitle:
      "Monitor net payout settlements, room inventory, property verification status, and incoming stays.",
  },
  properties: {
    title: "My Properties",
    subtitle:
      "Add new properties or edit hotel details (submitted changes go through StayLux Admin verification).",
  },
  availability: {
    title: "Room Availability & Blackout Dates (Instant)",
    subtitle:
      "Adjust live room counts and block dates immediately — no Admin verification delay required.",
  },
  bookings: {
    title: "Verified Reservations",
    subtitle:
      "View confirmed and pending stays coordinated by the StayLux concierge desk with your net payout breakdown.",
  },
  finance: {
    title: "Net Payouts & Statements",
    subtitle:
      "Track 24-hour scheduled settlements, historical transfers, and printable financial statements after commission.",
  },
  bank: {
    title: "Payout Bank Details",
    subtitle:
      "Manage the receiving bank account where StayLux Admin transfers your net payouts every 24 hours.",
  },
  offers: {
    title: "Hotel Offers & Promo Codes",
    subtitle:
      "Create seasonal promotions exclusive to your rooms to boost direct bookings.",
  },
  reviews: {
    title: "Guest Reviews & Ratings",
    subtitle: "Read verified guest feedback across your properties.",
  },
  account: {
    title: "Business Profile & Account",
    subtitle:
      "Manage your private hotel business contacts, password status, and offboarding settings.",
  },
};

const PartnerDashboardPage = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const [creatingHotel, setCreatingHotel] = useState(false);

  const {
    data: stats,
    isLoading: loadingStats,
    isFetching: fetchingStats,
    refetch: refetchStats,
  } = useGetPartnerStatsQuery();
  const {
    data: myHotels = [],
    isLoading: loadingHotels,
    refetch: refetchHotels,
  } = useGetPartnerHotelsQuery();
  const { data: bookingsData, refetch: refetchBookings } =
    useGetPartnerBookingsQuery();
  const { data: profileData, refetch: refetchProfile } =
    useGetMyPartnerProfileQuery();

  const partnerProfile = profileData?.profile;
  const bookings = bookingsData?.bookings || [];
  const missingBankDetails =
    Boolean(partnerProfile) &&
    !partnerProfile?.payoutBankDetails?.accountNumber;

  const pendingHotelsCount = myHotels.filter(
    (h) => h.approvalStatus === "pending"
  ).length;
  const overduePayout = (stats?.payoutOverdue || 0) > 0;
  const attentionCount =
    (missingBankDetails ? 1 : 0) +
    (partnerProfile?.mustChangePassword ? 1 : 0) +
    pendingHotelsCount;

  const navGroups = [
    {
      title: "Command",
      items: [
        {
          id: "overview",
          label: "Property Overview",
          icon: LayoutDashboard,
          badge: attentionCount > 0 ? attentionCount : undefined,
          badgeTone: "amber",
          alertDot: attentionCount > 0,
        },
      ],
    },
    {
      title: "Property Operations",
      items: [
        {
          id: "properties",
          label: "My Properties",
          icon: Building2,
          badge:
            pendingHotelsCount > 0
              ? `${pendingHotelsCount} pending`
              : myHotels.length,
          badgeTone: pendingHotelsCount > 0 ? "amber" : "neutral",
          alertDot: pendingHotelsCount > 0,
        },
        {
          id: "availability",
          label: "Room Availability",
          icon: CalendarRange,
          badge: "Instant",
          badgeTone: "emerald",
        },
        {
          id: "bookings",
          label: "Reservations",
          icon: CalendarCheck2,
          badge: bookings.length > 0 ? bookings.length : undefined,
          badgeTone: "neutral",
        },
      ],
    },
    {
      title: "Revenue & Growth",
      items: [
        {
          id: "finance",
          label: "Net Payouts",
          icon: Wallet,
          badge: overduePayout ? "Overdue" : undefined,
          badgeTone: "red",
          alertDot: overduePayout,
        },
        {
          id: "bank",
          label: "Payout Bank Details",
          icon: Landmark,
          badge: missingBankDetails ? "Required" : undefined,
          badgeTone: "amber",
          alertDot: missingBankDetails,
        },
        {
          id: "offers",
          label: "Hotel Offers",
          icon: Tag,
        },
        {
          id: "reviews",
          label: "Guest Reviews",
          icon: Star,
        },
      ],
    },
    {
      title: "Business Account",
      items: [
        {
          id: "account",
          label: "Business Profile",
          icon: UserCog,
        },
      ],
    },
  ];

  const handleRefreshAll = () => {
    refetchStats();
    refetchHotels();
    refetchBookings();
    refetchProfile();
    toast.success("Synced latest property & payout data");
  };

  const meta = SECTION_META[activeTab] || SECTION_META.overview;
  const businessLabel =
    partnerProfile?.businessName ||
    myHotels[0]?.name ||
    "Hotel Partner Workspace";

  return (
    <>
      <PortalShell
        theme="partner"
        portalLabel="Partner Extranet"
        workspaceTitle={businessLabel}
        workspaceSubtitle={`${myHotels.length} ${
          myHotels.length === 1 ? "property" : "properties"
        } · ${stats?.totalRooms ?? 0} rooms`}
        workspaceStatusDot={missingBankDetails ? "amber" : "emerald"}
        navGroups={navGroups}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        sectionTitle={meta.title}
        sectionSubtitle={meta.subtitle}
        attentionCount={attentionCount}
        onAttentionClick={() =>
          setActiveTab(missingBankDetails ? "bank" : "overview")
        }
        signOutRedirect="/partner/sign-in"
        headerActions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefreshAll}
              disabled={fetchingStats}
              className="h-9 rounded-xl border-neutral-200 bg-white hover:bg-neutral-50 gap-1.5 text-xs font-semibold"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${fetchingStats ? "animate-spin" : ""}`}
              />
              <span className="hidden md:inline">Sync</span>
            </Button>
            <Button
              size="sm"
              onClick={() => setCreatingHotel(true)}
              className="h-9 rounded-xl gap-1.5 bg-[#081513] hover:bg-[#102924] text-white text-xs font-semibold shrink-0"
            >
              <Plus className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Add Property</span>
            </Button>
          </div>
        }
      >
        {/* Persistent Action Required Banners for Payout Bank Details & One-Time Password */}
        {missingBankDetails && activeTab !== "bank" && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-sm text-amber-950">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-xs sm:text-sm">
                  Update Your Payout Bank Details As Soon As Possible
                </p>
                <p className="text-xs text-amber-900 mt-0.5">
                  To receive 24-hour net payouts for confirmed reservations,
                  please add your hotel&apos;s receiving bank account.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              onClick={() => setActiveTab("bank")}
              className="bg-amber-600 hover:bg-amber-700 text-white rounded-lg shrink-0"
            >
              Update Bank Details
            </Button>
          </div>
        )}

        {partnerProfile?.mustChangePassword && activeTab !== "account" && (
          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-blue-950">
            <span className="flex items-center gap-2 font-medium">
              <KeyRound className="h-4 w-4 text-blue-600 shrink-0" />
              You signed in with a One-Time Password. Please update your
              password via your bottom-left account menu → Manage account →
              Security.
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setActiveTab("account")}
              className="h-7 text-xs bg-white rounded-lg shrink-0"
            >
              Open Profile Settings
            </Button>
          </div>
        )}

        {activeTab === "overview" && (
          <PartnerOverviewPanel
            stats={stats}
            loadingStats={loadingStats}
            hotels={myHotels}
            bookings={bookings}
            partnerProfile={partnerProfile}
            missingBankDetails={missingBankDetails}
            onNavigate={setActiveTab}
            onOpenCreate={() => setCreatingHotel(true)}
          />
        )}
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
        {activeTab === "bank" && (
          <PartnerAccountSettings
            section="bank"
            onOpenPayouts={() => setActiveTab("finance")}
          />
        )}
        {activeTab === "offers" && <PartnerOffersManager hotels={myHotels} />}
        {activeTab === "reviews" && <PartnerReviewsManager />}
        {activeTab === "account" && (
          <PartnerAccountSettings section="profile" />
        )}
      </PortalShell>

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
    </>
  );
};

export default PartnerDashboardPage;
