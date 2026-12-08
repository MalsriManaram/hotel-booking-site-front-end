import { useState } from "react";
import {
  Building2,
  CalendarCheck2,
  Cpu,
  FileText,
  HelpCircle,
  Landmark,
  LayoutDashboard,
  Mail,
  MapPin,
  RefreshCw,
  Tag,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  useGetAdminStatsQuery,
  useGetAdminAllHotelsQuery,
  useGetAllBookingsQuery,
  useGetAllContactsQuery,
} from "@/lib/api";
import PortalShell from "@/components/portal/PortalShell";
import AdminOverviewPanel from "@/components/admin/AdminOverviewPanel";
import AdminBookingsManager from "@/components/admin/AdminBookingsManager";
import AdminHotelsManager from "@/components/admin/AdminHotelsManager";
import AdminPartnersManager from "@/components/admin/AdminPartnersManager";
import AdminFinanceManager from "@/components/admin/AdminFinanceManager";
import AdminBankSettingsManager from "@/components/admin/AdminBankSettingsManager";
import AdminOffersManager from "@/components/admin/AdminOffersManager";
import AdminDestinationsManager from "@/components/admin/AdminDestinationsManager";
import AdminFaqsManager from "@/components/admin/AdminFaqsManager";
import AdminSiteContentManager from "@/components/admin/site-content/AdminSiteContentManager";
import AdminAiBudgetManager from "@/components/admin/AdminAiBudgetManager";
import AdminContactsManager from "@/components/admin/AdminContactsManager";
import { Button } from "@/components/ui/button";

const SECTION_META = {
  dashboard: {
    title: "Executive Operations Overview",
    subtitle:
      "Real-time revenue telemetry, bank transfer verifications, property approvals, and platform triage.",
  },
  bookings: {
    title: "Reservations & Bank Verification",
    subtitle:
      "Inspect transfer proofs, confirm guest stays, process eligible refunds, and manage booking records.",
  },
  hotels: {
    title: "Properties & Verification Queue",
    subtitle:
      "Approve submitted or edited hotel listings, inspect assigned partners (read-only), and manage catalog visibility.",
  },
  partners: {
    title: "Hotel Partner Network",
    subtitle:
      "Add hotel partners manually with one-time passwords or review submitted Partner Acceptance Forms.",
  },
  finance: {
    title: "Hotel Partner Payouts",
    subtitle:
      "Track 24-hour partner payout dispatch balances, per-hotel commissions, and itemized settlement transfers.",
  },
  "bank-settings": {
    title: "Bank Details & Payout Policy",
    subtitle:
      "Configure StayLux's official receiving bank account, default commission %, hold window, and 24-hour payout SLA.",
  },
  offers: {
    title: "Offers & Promotional Codes",
    subtitle: "Create and moderate seasonal deals and platform-wide promo codes.",
  },
  destinations: {
    title: "Curated Destinations",
    subtitle: "Manage featured regional guides and destination showcases.",
  },
  faqs: {
    title: "Guest & Partner FAQs",
    subtitle: "Maintain policy answers for bank transfers, refunds, and partner onboarding.",
  },
  pages: {
    title: "Pages, Contact & Currencies",
    subtitle:
      "Update public site copy, concierge contact info, and multi-currency exchange rates.",
  },
  ai: {
    title: "AI Concierge Budget & Guardrails",
    subtitle: "Monitor AI usage limits, vector index health, and daily request budgets.",
  },
  contacts: {
    title: "Guest Inquiries Desk",
    subtitle: "Review and resolve contact form messages submitted by travelers and hospitality teams.",
  },
};

const AdminDashboardPage = () => {
  const [activeTab, setActiveTab] = useState("dashboard");

  const {
    data: stats,
    isLoading: loadingStats,
    isFetching: fetchingStats,
    refetch: refetchStats,
  } = useGetAdminStatsQuery();
  const { data: hotelsData = [], refetch: refetchHotels } =
    useGetAdminAllHotelsQuery();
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

  const hotels = Array.isArray(hotelsData)
    ? hotelsData
    : hotelsData?.hotels || [];
  const bookings = bookingsData?.bookings || [];
  const contacts = contactsData?.contacts || [];

  const pendingBankCount =
    stats?.pendingBankVerifyCount ?? stats?.whatsappPendingCount ?? 0;
  const pendingHotelsCount = stats?.pendingHotelsCount ?? 0;
  const pendingPartnerApps = stats?.pendingPartnerAppsCount ?? 0;
  const overduePayoutCount = stats?.overduePayoutCount ?? 0;
  const unreadContactsCount = stats?.unreadContactsCount ?? 0;

  const totalAttention =
    pendingBankCount +
    pendingHotelsCount +
    pendingPartnerApps +
    overduePayoutCount +
    (stats?.pendingRefundCount ?? 0);

  const navGroups = [
    {
      title: "Command",
      items: [
        {
          id: "dashboard",
          label: "Executive Overview",
          icon: LayoutDashboard,
          badge: totalAttention > 0 ? totalAttention : undefined,
          badgeTone: overduePayoutCount > 0 ? "red" : "amber",
          alertDot: totalAttention > 0,
        },
      ],
    },
    {
      title: "Operations",
      items: [
        {
          id: "bookings",
          label: "Reservations",
          icon: CalendarCheck2,
          badge:
            pendingBankCount > 0
              ? `${pendingBankCount} new`
              : bookings.length,
          badgeTone: pendingBankCount > 0 ? "amber" : "neutral",
          alertDot: pendingBankCount > 0,
        },
        {
          id: "hotels",
          label: "Properties",
          icon: Building2,
          badge:
            pendingHotelsCount > 0
              ? `${pendingHotelsCount} pending`
              : hotels.length,
          badgeTone: pendingHotelsCount > 0 ? "amber" : "neutral",
          alertDot: pendingHotelsCount > 0,
        },
        {
          id: "partners",
          label: "Hotel Partners",
          icon: Users,
          badge: pendingPartnerApps > 0 ? pendingPartnerApps : undefined,
          badgeTone: "amber",
          alertDot: pendingPartnerApps > 0,
        },
        {
          id: "contacts",
          label: "Guest Inquiries",
          icon: Mail,
          badge:
            unreadContactsCount > 0
              ? unreadContactsCount
              : contacts.length > 0
              ? contacts.length
              : undefined,
          badgeTone: unreadContactsCount > 0 ? "amber" : "neutral",
          alertDot: unreadContactsCount > 0,
        },
      ],
    },
    {
      title: "Finance",
      items: [
        {
          id: "finance",
          label: "Hotel Payouts",
          icon: Wallet,
          badge:
            overduePayoutCount > 0
              ? `${overduePayoutCount} overdue`
              : undefined,
          badgeTone: "red",
          alertDot: overduePayoutCount > 0,
        },
        {
          id: "bank-settings",
          label: "Bank Details",
          icon: Landmark,
        },
      ],
    },
    {
      title: "Catalog & CMS",
      items: [
        { id: "offers", label: "Offers & Promos", icon: Tag },
        { id: "destinations", label: "Destinations", icon: MapPin },
        { id: "faqs", label: "FAQs", icon: HelpCircle },
        { id: "pages", label: "Pages & Currencies", icon: FileText },
        { id: "ai", label: "AI Budget", icon: Cpu },
      ],
    },
  ];

  const handleRefreshAll = () => {
    refetchStats();
    refetchHotels();
    refetchBookings();
    refetchContacts();
    toast.success("Refreshed live platform data");
  };

  const meta = SECTION_META[activeTab] || SECTION_META.dashboard;

  return (
    <PortalShell
      theme="admin"
      portalLabel="Admin Console"
      workspaceTitle="StayLux Control Center"
      workspaceSubtitle={`${hotels.length} properties · ${bookings.length} reservations`}
      workspaceStatusDot={totalAttention > 0 ? "amber" : "emerald"}
      navGroups={navGroups}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      sectionTitle={meta.title}
      sectionSubtitle={meta.subtitle}
      attentionCount={totalAttention}
      onAttentionClick={() => setActiveTab("dashboard")}
      signOutRedirect="/admin/sign-in"
      headerActions={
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
          <span className="hidden sm:inline">Sync</span>
        </Button>
      }
    >
      {activeTab === "dashboard" && (
        <AdminOverviewPanel
          stats={stats}
          loadingStats={loadingStats}
          hotels={hotels}
          bookings={bookings}
          contacts={contacts}
          onNavigate={setActiveTab}
        />
      )}
      {activeTab === "bookings" && (
        <AdminBookingsManager
          bookings={bookings}
          isLoading={loadingBookings}
          isError={bookingsError}
          onRetry={refetchBookings}
        />
      )}
      {activeTab === "hotels" && <AdminHotelsManager />}
      {activeTab === "partners" && <AdminPartnersManager />}
      {activeTab === "finance" && (
        <AdminFinanceManager
          onOpenBankSettings={() => setActiveTab("bank-settings")}
        />
      )}
      {activeTab === "bank-settings" && <AdminBankSettingsManager />}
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
    </PortalShell>
  );
};

export default AdminDashboardPage;
