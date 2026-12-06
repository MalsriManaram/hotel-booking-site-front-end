import { useUser } from "@clerk/clerk-react";
import { Navigate, Outlet } from "react-router";
import { Skeleton } from "@/components/ui/skeleton";

const PartnerProtectedLayout = () => {
  const { user, isLoaded } = useUser();

  if (!isLoaded) {
    return (
      <div className="container mx-auto px-4 py-8 min-h-screen">
        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-32 w-full rounded-lg" />
            <Skeleton className="h-12 w-40 rounded-lg" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-32 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  const role = user?.publicMetadata?.role;
  const isPartner = role === "hotel_partner" || role === "hotel";

  if (!user) {
    return <Navigate to="/sign-in" replace />;
  }

  if (role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  if (!isPartner) {
    return <Navigate to="/become-partner" replace />;
  }

  return <Outlet />;
};

export default PartnerProtectedLayout;
