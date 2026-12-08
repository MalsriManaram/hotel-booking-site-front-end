import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import "./index.css";

import { store } from "./lib/store";
import { Provider } from "react-redux";
import { ClerkProvider } from "@clerk/clerk-react";

import ClerkAuthBridge from "./components/auth/ClerkAuthBridge";
import ErrorBoundary from "./components/common/ErrorBoundary";
import ScrollToTop from "./components/common/ScrollToTop";
import { Skeleton } from "./components/ui/skeleton";

import RootLayout from "./layouts/root-layout.layout";
import MainLayout from "./layouts/main.layout";
import ProtectedLayout from "./layouts/protected.layout";
import AdminProtectedLayout from "./layouts/admin-protected.layout";
import PartnerProtectedLayout from "./layouts/partner-protected.layout";
import PublicSiteLayout from "./layouts/public-site.layout";

// Route-level code splitting so heavy dashboards and secondary pages load on demand
const HomePage = lazy(() => import("./pages/home.page"));
const ExploreHotelsPage = lazy(() => import("./pages/explore-hotels.page"));
const DestinationsPage = lazy(() => import("./pages/destinations.page"));
const OffersPage = lazy(() => import("./pages/offers.page"));
const FaqPage = lazy(() => import("./pages/faq.page"));
const HotelPage = lazy(() => import("./pages/hotel.page"));
const AdminDashboardPage = lazy(() => import("./pages/admin-dashboard.page"));
const PartnerDashboardPage = lazy(() => import("./pages/partner-dashboard.page"));
const BecomePartnerPage = lazy(() => import("./pages/become-partner.page"));
const AccountPage = lazy(() => import("./pages/account-page"));
const ContactUs = lazy(() => import("./pages/contact-us.page"));
const AboutUs = lazy(() => import("./pages/about-us.page"));
const PrivacyPolicyPage = lazy(() => import("./pages/privacy-policy.page"));
const TermsPage = lazy(() => import("./pages/terms.page"));
const NotFoundPage = lazy(() => import("./pages/not-found.page"));

const SignInPage = lazy(() => import("./pages/auth/sign-in.page"));
const SignUpPage = lazy(() => import("./pages/auth/sign-up.page"));
const PartnerSignInPage = lazy(() => import("./pages/auth/partner-sign-in.page"));
const PartnerSignUpPage = lazy(() => import("./pages/auth/partner-sign-up.page"));
const PartnerOnboardingPage = lazy(() =>
  import("./pages/auth/partner-onboarding.page")
);
const AdminSignInPage = lazy(() => import("./pages/auth/admin-sign-in.page"));

const PageRouteFallback = () => (
  <main className="max-w-7xl mx-auto px-4 md:px-8 py-12 min-h-[70vh] space-y-6">
    <Skeleton className="h-12 w-72 rounded-xl" />
    <Skeleton className="h-56 w-full rounded-3xl" />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <Skeleton className="h-52 w-full rounded-2xl" />
      <Skeleton className="h-52 w-full rounded-2xl" />
      <Skeleton className="h-52 w-full rounded-2xl" />
    </div>
  </main>
);

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!PUBLISHABLE_KEY) {
  throw new Error("Add your Clerk Publishable Key to .env.local file");
}

const App = () => {
  return (
    <ErrorBoundary>
      <ClerkProvider publishableKey={PUBLISHABLE_KEY}>
        <ClerkAuthBridge />
        <Provider store={store}>
          <BrowserRouter>
            <ScrollToTop />
            <Suspense fallback={<PageRouteFallback />}>
              <Routes>
                <Route element={<RootLayout />}>
                  {/* Hidden Admin Console Login — standalone dark shell, never linked in public UI */}
                  <Route path="/admin/sign-in/*" element={<AdminSignInPage />} />
                  <Route
                    path="/admin/login"
                    element={<Navigate to="/admin/sign-in" replace />}
                  />

                  {/* Dedicated Full-Viewport Admin & Hotel Partner Portals (No Consumer Header/Footer) */}
                  <Route element={<AdminProtectedLayout />}>
                    <Route path="/admin" element={<AdminDashboardPage />} />
                  </Route>

                  <Route element={<PartnerProtectedLayout />}>
                    <Route path="/partner" element={<PartnerDashboardPage />} />
                  </Route>

                  <Route element={<MainLayout />}>
                    {/* Guest-facing pages: hidden from admins & partners */}
                    <Route element={<PublicSiteLayout />}>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/hotels" element={<ExploreHotelsPage />} />
                      <Route path="/destinations" element={<DestinationsPage />} />
                      <Route path="/offers" element={<OffersPage />} />
                      <Route path="/faq" element={<FaqPage />} />
                      <Route path="/about-us" element={<AboutUs />} />
                      <Route path="/contact-us" element={<ContactUs />} />
                    </Route>

                    {/* Hotel detail, partner onboarding & legal pages stay reachable to guests, partners & admins */}
                    <Route path="/become-partner" element={<BecomePartnerPage />} />
                    <Route path="/hotels/:id" element={<HotelPage />} />
                    <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                    <Route path="/terms" element={<TermsPage />} />

                    <Route element={<ProtectedLayout />}>
                      <Route path="/account" element={<AccountPage />} />
                    </Route>

                    {/* Separated Guest & Hotel Partner Clerk Auth Portals */}
                    <Route path="/sign-in/*" element={<SignInPage />} />
                    <Route path="/sign-up/*" element={<SignUpPage />} />
                    <Route path="/partner/sign-in/*" element={<PartnerSignInPage />} />
                    <Route path="/partner/sign-up/*" element={<PartnerSignUpPage />} />
                    <Route
                      path="/partner/onboarding"
                      element={<PartnerOnboardingPage />}
                    />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </Provider>
      </ClerkProvider>
    </ErrorBoundary>
  );
};

export default App;
