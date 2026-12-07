import { useState } from "react";
import { Building2, CalendarCheck2, DollarSign, Mail } from "lucide-react";
import {
  useGetAdminStatsQuery,
  useGetAdminAllHotelsQuery,
  useGetAllBookingsQuery,
  useGetAllContactsQuery,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { KpiRowSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";

import AdminBookingsManager from "@/components/admin/AdminBookingsManager";
import AdminHotelsManager from "@/components/admin/AdminHotelsManager";
import AdminPartnersManager from "@/components/admin/AdminPartnersManager";
import AdminFinanceManager from "@/components/admin/AdminFinanceManager";
import AdminOffersManager from "@/components/admin/AdminOffersManager";
import AdminDestinationsManager from "@/components/admin/AdminDestinationsManager";
import AdminFaqsManager from "@/components/admin/AdminFaqsManager";
import AdminSiteContentManager from "@/components/admin/site-content/AdminSiteContentManager";
import AdminAiBudgetManager from "@/components/admin/AdminAiBudgetManager";
import AdminContactsManager from "@/components/admin/AdminContactsManager";

const AdminDashboardPage = () => {
  const { formatPrice } = useCurrency();
  const [activeTab, setActiveTab] = useState("overview");

  const { data: stats, isLoading: loadingStats } = useGetAdminStatsQuery();
  const { data: hotelsData = [] } = useGetAdminAllHotelsQuery();
  const {
    data: bookingsData,
    isLoading: loadingBookings,
    isError: bookingsError,
    refetch: refetchBookings,
  } = useGetAllBookingsQuery();
  const {
    data: contactsData,
    isLoading: loadingContacts,
    isError: contactsError,
    refetch: refetchContacts,
  } = useGetAllContactsQuery();

  const hotels = Array.isArray(hotelsData) ? hotelsData : hotelsData?.hotels || [];
  const bookings = bookingsData?.bookings || [];
  const contacts = contactsData?.contacts || [];

  const tabs = [
    { id: "overview", label: `Reservations (${bookings.length})` },
    {
      id: "hotels",
      label: `Properties (${hotels.length})${
        stats?.pendingHotelsCount ? ` • ${stats.pendingHotelsCount} pending` : ""
      }`,
    },
    {
      id: "partners",
      label: `Partners${
        stats?.pendingPartnerAppsCount
          ? ` (${stats.pendingPartnerAppsCount} pending)`
          : ""
      }`,
    },
    {
      id: "finance",
      label: `Bank & Payouts${
        stats?.overduePayoutCount
          ? ` (${stats.overduePayoutCount} overdue)`
          : ""
      }`,
    },
    { id: "offers", label: "Offers & Promos" },
    { id: "destinations", label: "Destinations" },
    { id: "faqs", label: "FAQs" },
    { id: "pages", label: "Pages & Currencies" },
    { id: "ai", label: "AI Budget" },
    { id: "contacts", label: `Inquiries (${contacts.length})` },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 md:px-8 py-8 min-h-screen space-y-8">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold">
          StayLux Admin Control Center
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Verify bank transfers, confirm reservations, manage hotel net payouts
          &amp; refunds, approve properties, and update site content.
        </p>
      </div>

      {loadingStats ? (
        <KpiRowSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="rounded-2xl">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold">
                  Confirmed Revenue
                </p>
                <p className="text-2xl font-bold mt-1">
                  {formatPrice(stats?.totalRevenue || 0)}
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
                  Reservations
                </p>
                <p className="text-2xl font-bold mt-1">
                  {stats?.totalBookings ?? bookings.length}
                </p>
                <p className="text-xs text-muted-foreground">
                  {stats?.pendingBankVerifyCount ?? stats?.whatsappPendingCount ?? 0} awaiting bank verification
                  {stats?.pendingRefundCount
                    ? ` • ${stats.pendingRefundCount} refund due`
                    : ""}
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
                  Listed Properties
                </p>
                <p className="text-2xl font-bold mt-1">
                  {stats?.hotelsCount ?? hotels.length}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-blue-100 text-blue-700">
                <Building2 className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold">
                  Unread Inquiries
                </p>
                <p className="text-2xl font-bold mt-1">
                  {stats?.unreadContactsCount ?? 0}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-purple-100 text-purple-700">
                <Mail className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 bg-neutral-100/90 border border-neutral-200/80 p-1.5 rounded-2xl">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTab === tab.id
                ? "bg-neutral-950 text-amber-300 shadow-xs"
                : "text-neutral-700 hover:bg-white hover:text-neutral-950"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <AdminBookingsManager
          bookings={bookings}
          isLoading={loadingBookings}
          isError={bookingsError}
          onRetry={refetchBookings}
        />
      )}
      {activeTab === "hotels" && <AdminHotelsManager />}
      {activeTab === "partners" && <AdminPartnersManager />}
      {activeTab === "finance" && <AdminFinanceManager />}
      {activeTab === "offers" && <AdminOffersManager />}
      {activeTab === "destinations" && <AdminDestinationsManager />}
      {activeTab === "faqs" && <AdminFaqsManager />}
      {activeTab === "pages" && <AdminSiteContentManager />}
      {activeTab === "ai" && <AdminAiBudgetManager />}
      {activeTab === "contacts" && (
        <AdminContactsManager
          contacts={contacts}
          isLoading={loadingContacts}
          isError={contactsError}
          onRetry={refetchContacts}
        />
      )}
    </main>
  );
};

export default AdminDashboardPage;
