import { useState } from "react";
import { useClerk, useUser, UserButton } from "@clerk/clerk-react";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Globe,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useCurrency } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import logo from "/assets/hero/logo.png";

const BADGE_STYLES = {
  red: "bg-red-500/20 text-red-300 border border-red-500/35",
  amber: "bg-amber-400/20 text-amber-200 border border-amber-400/35",
  emerald: "bg-emerald-400/20 text-emerald-200 border border-emerald-400/35",
  neutral: "bg-white/10 text-neutral-300 border border-white/15",
};

const PortalShell = ({
  theme = "admin",
  portalLabel = "Admin Console",
  workspaceTitle = "StayLux Operations",
  workspaceSubtitle = "",
  workspaceStatusDot = "emerald",
  navGroups = [],
  activeTab,
  onSelectTab,
  sectionTitle,
  sectionSubtitle,
  headerActions = null,
  attentionCount = 0,
  onAttentionClick,
  signOutRedirect = "/",
  children,
}) => {
  const { user } = useUser();
  const { signOut } = useClerk();
  const { code, currencies, changeCurrency } = useCurrency();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);

  const isAdminTheme = theme === "admin";
  const displayName =
    user?.fullName ||
    user?.username ||
    user?.primaryEmailAddress?.emailAddress ||
    (isAdminTheme ? "Platform Admin" : "Hotel Partner");

  const activeNavItem = navGroups
    .flatMap((g) => g.items)
    .find((item) => item.id === activeTab);

  const renderSidebarBody = (isMobile = false) => {
    const isCompact = !isMobile && collapsed;

    return (
      <div className="flex flex-col h-full text-white select-none">
        {/* Brand Header */}
        <div
          className="h-16 px-4 flex items-center justify-between shrink-0 border-b"
          style={{ borderColor: "var(--portal-rail-border)" }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: "var(--portal-rail-elevated)",
                borderColor: "var(--portal-rail-border)",
              }}
            >
              <img src={logo} alt="StayLux" className="h-6 w-auto" />
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <p className="font-display text-lg font-bold leading-none tracking-wide text-white truncate">
                  StayLux
                </p>
                <p
                  className="text-[10px] uppercase tracking-[0.18em] font-semibold mt-1 truncate"
                  style={{ color: "var(--portal-accent-text)" }}
                >
                  {portalLabel}
                </p>
              </div>
            )}
          </div>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10"
              aria-label="Close Navigation"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Workspace Identity Strip */}
        {!isCompact && (
          <div className="px-3.5 pt-4 pb-2 shrink-0">
            <div
              className="rounded-xl p-3 border"
              style={{
                backgroundColor: "var(--portal-rail-elevated)",
                borderColor: "var(--portal-rail-border)",
              }}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full shrink-0 ${
                    workspaceStatusDot === "amber"
                      ? "bg-amber-400 animate-pulse"
                      : "bg-emerald-400"
                  }`}
                />
                <p className="text-xs font-semibold text-white truncate">
                  {workspaceTitle}
                </p>
              </div>
              {workspaceSubtitle && (
                <p className="text-[11px] text-neutral-400 mt-1 truncate pl-4">
                  {workspaceSubtitle}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Grouped Navigation Items */}
        <nav
          aria-label={`${portalLabel} Navigation`}
          className="flex-1 overflow-y-auto portal-scrollbar px-3 py-3 space-y-5"
        >
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              {!isCompact && (
                <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                  {group.title}
                </p>
              )}

              {group.items.map((item) => {
                const Icon = item.icon;
                const active = item.id === activeTab;
                const badgeTone = BADGE_STYLES[item.badgeTone || "neutral"];

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      if (isMobile) setMobileOpen(false);
                    }}
                    title={isCompact ? item.label : undefined}
                    className={`group relative w-full flex items-center ${
                      isCompact ? "justify-center px-2" : "justify-between px-3"
                    } py-2.5 rounded-xl text-xs font-medium transition-all duration-150 ${
                      active
                        ? "text-white font-semibold shadow-sm"
                        : "text-neutral-400 hover:text-white hover:bg-white/[0.06]"
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: "var(--portal-accent-soft)",
                            boxShadow:
                              "inset 0 0 0 1px var(--portal-rail-border)",
                          }
                        : undefined
                    }
                  >
                    {active && (
                      <span
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full"
                        style={{ backgroundColor: "var(--portal-accent)" }}
                      />
                    )}

                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className="h-4 w-4 shrink-0 transition-colors"
                        style={
                          active
                            ? { color: "var(--portal-accent-text)" }
                            : undefined
                        }
                      />
                      {!isCompact && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </span>

                    {!isCompact && item.badge !== undefined && item.badge !== null && item.badge !== "" && (
                      <span
                        className={`ml-2 shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums leading-none ${badgeTone}`}
                      >
                        {item.badge}
                      </span>
                    )}

                    {isCompact && item.alertDot && (
                      <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-amber-400" />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Rail Account Footer */}
        <div
          className="p-3 border-t shrink-0"
          style={{ borderColor: "var(--portal-rail-border)" }}
        >
          <div
            className={`flex items-center ${
              isCompact ? "justify-center" : "justify-between gap-2.5 px-1.5 py-1"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <UserButton
                appearance={{
                  elements: {
                    avatarBox: "h-8 w-8 ring-1 ring-white/20",
                  },
                }}
              />
              {!isCompact && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {displayName}
                  </p>
                  <p className="text-[10px] text-neutral-400 truncate">
                    {isAdminTheme ? "Super Administrator" : "Verified Partner"}
                  </p>
                </div>
              )}
            </div>

            {!isCompact && (
              <button
                type="button"
                onClick={() => signOut({ redirectUrl: signOutRedirect })}
                title="Sign Out"
                aria-label="Sign Out"
                className="p-1.5 rounded-lg text-neutral-400 hover:text-red-300 hover:bg-red-500/10 transition-colors shrink-0"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      data-portal={theme}
      className="min-h-screen flex w-full"
      style={{ backgroundColor: "var(--portal-canvas)" }}
    >
      {/* Desktop Persistent Sidebar Rail */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen transition-[width] duration-200 border-r z-30 ${
          collapsed ? "w-[74px]" : "w-64"
        }`}
        style={{
          backgroundColor: "var(--portal-rail)",
          borderColor: "var(--portal-rail-border)",
        }}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10 border-r"
            style={{
              backgroundColor: "var(--portal-rail)",
              borderColor: "var(--portal-rail-border)",
            }}
          >
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Main Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Dedicated Sticky Top Command Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-neutral-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-xl text-neutral-700 hover:bg-neutral-100"
              aria-label="Open Navigation Menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-medium text-neutral-500">
                <span className="hidden sm:inline">{portalLabel}</span>
                <span className="hidden sm:inline text-neutral-300">/</span>
                <span className="font-semibold text-neutral-900 truncate">
                  {activeNavItem?.label || sectionTitle}
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 hidden md:block truncate">
                {new Date().toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {attentionCount > 0 && onAttentionClick && (
              <button
                type="button"
                onClick={onAttentionClick}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-semibold transition-colors"
                title="Items requiring attention"
              >
                <Bell className="h-3.5 w-3.5 text-amber-600" />
                <span className="tabular-nums">{attentionCount}</span>
                <span className="hidden sm:inline">Pending</span>
              </button>
            )}

            {/* Display Currency Selector */}
            <Popover open={currencyOpen} onOpenChange={setCurrencyOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 px-2.5 gap-1.5 rounded-xl border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-800"
                >
                  <Globe className="h-3.5 w-3.5 text-neutral-500" />
                  <span className="text-xs font-semibold tabular-nums">
                    {code}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-48 p-2 bg-white text-neutral-950 border border-neutral-200 shadow-xl rounded-xl"
                align="end"
              >
                <p className="text-[10px] uppercase tracking-wider font-bold text-neutral-500 px-2.5 py-1.5">
                  Display Currency
                </p>
                <div className="space-y-0.5 max-h-64 overflow-y-auto">
                  {currencies.map((curr) => (
                    <button
                      key={curr.code}
                      type="button"
                      onClick={() => {
                        changeCurrency(curr.code);
                        setCurrencyOpen(false);
                      }}
                      className={`w-full text-left text-xs px-2.5 py-2 rounded-lg flex justify-between items-center transition-colors ${
                        code === curr.code
                          ? "bg-neutral-950 text-amber-300 font-semibold"
                          : "hover:bg-neutral-100 text-neutral-800"
                      }`}
                    >
                      <span>{curr.label}</span>
                      {code === curr.code && <span>✓</span>}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            {headerActions}

            <div className="lg:hidden pl-1">
              <UserButton />
            </div>
          </div>
        </header>

        {/* Scrollable Workspace Canvas */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
          {(sectionTitle || sectionSubtitle) && (
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-neutral-200/80">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
                  {sectionTitle}
                </h1>
                {sectionSubtitle && (
                  <p className="text-xs sm:text-sm text-neutral-600 mt-1 max-w-2xl">
                    {sectionSubtitle}
                  </p>
                )}
              </div>
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
};

export default PortalShell;
