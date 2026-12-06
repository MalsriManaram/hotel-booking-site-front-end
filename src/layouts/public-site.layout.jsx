import { useUser } from "@clerk/clerk-react";
import { Navigate, Outlet } from "react-router";

// Public, guest-facing pages (Home, Hotels, Destinations, Offers, FAQ, About, Contact).
// Admin and Hotel Partner accounts are redirected to their dedicated control panels.
const PublicSiteLayout = () => {
  const { user, isLoaded } = useUser();

  if (isLoaded) {
    const role = user?.publicMetadata?.role;
    if (role === "admin") {
      return <Navigate to="/admin" replace />;
    }
    if (role === "hotel_partner" || role === "hotel") {
      return <Navigate to="/partner" replace />;
    }
  }

  return <Outlet />;
};

export default PublicSiteLayout;
