import { useUser } from "@clerk/clerk-react";
import { Navigate, Outlet } from "react-router";
import { DashboardShellSkeleton } from "@/components/common/skeletons";

const AdminProtectedLayout = () => {
  const { user, isLoaded } = useUser();

  if (!isLoaded) {
    return <DashboardShellSkeleton />;
  }

  if (!user) {
    return <Navigate to="/admin/sign-in" replace />;
  }

  const role = user.publicMetadata?.role;
  if (role === "hotel_partner" || role === "hotel") {
    return <Navigate to="/partner" replace />;
  }

  if (role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default AdminProtectedLayout;
