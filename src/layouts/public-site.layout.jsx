import { useUser } from "@clerk/clerk-react";
import { Navigate, Outlet } from "react-router";

// Public, guest-facing pages (Home, Hotels, Destinations, Offers, FAQ, About, Contact).
// Admin accounts are sent to their dashboard instead of seeing the marketing site.
const PublicSiteLayout = () => {
  const { user, isLoaded } = useUser();

  if (isLoaded && user?.publicMetadata?.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return <Outlet />;
};

export default PublicSiteLayout;
