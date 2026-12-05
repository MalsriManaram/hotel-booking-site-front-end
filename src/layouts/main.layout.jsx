import { Outlet } from "react-router";
import { useUser } from "@clerk/clerk-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import AIConcierge from "@/components/AIConcierge";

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
