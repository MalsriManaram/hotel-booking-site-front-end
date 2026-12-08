import { useUser } from "@clerk/clerk-react";
import { Navigate, Outlet } from "react-router";
import { DashboardShellSkeleton } from "@/components/common/skeletons";

const PartnerProtectedLayout = () => {
  const { user, isLoaded } = useUser();

  if (!isLoaded) {
    return <DashboardShellSkeleton theme="partner" />;
  }

  const role = user?.publicMetadata?.role;
  const isPartner = role === "hotel_partner" || role === "hotel";

  if (!user) {
    return <Navigate to="/partner/sign-in" replace />;
  }

  if (role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  if (!role && user?.unsafeMetadata?.intendedRole === "hotel_partner") {
    return <Navigate to="/become-partner#partner-portal-section" replace />;
  }

  if (!isPartner) {
    return <Navigate to="/become-partner" replace />;
  }

  return <Outlet />;
};

export default PartnerProtectedLayout;
