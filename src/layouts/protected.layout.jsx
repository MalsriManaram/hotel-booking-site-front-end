import { useUser } from "@clerk/clerk-react";
import { Navigate, Outlet } from "react-router";
import { AccountProfileSkeleton } from "@/components/common/skeletons";

const ProtectedLayout = () => {
  const { isLoaded, isSignedIn } = useUser();

  if (!isLoaded) {
    return <AccountProfileSkeleton />;
  }

  if (!isSignedIn) {
    return <Navigate to="/sign-in" replace />;
  }

  return <Outlet />;
};

export default ProtectedLayout;
