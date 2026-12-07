import { Outlet } from "react-router";
import { useUser } from "@clerk/clerk-react";
import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import AIConcierge from "@/components/layout/AIConcierge";

const MainLayout = () => {
  const { user } = useUser();
  const isAdmin = user?.publicMetadata?.role === "admin";

  return (
    <>
      <Navigation />
      <Outlet />
      {/* The guest concierge isn't useful for admins managing the platform */}
      {!isAdmin && <AIConcierge />}
      <Footer />
    </>
  );
};

export default MainLayout;
