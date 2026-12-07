import { Outlet } from "react-router";
import { Toaster } from "@/components/ui/sonner";
import SiteConfigSync from "@/components/common/SiteConfigSync";

const RootLayout = () => {
  return (
    <>
      <SiteConfigSync />
      <Outlet />
      <Toaster />
    </>
  );
};

export default RootLayout;
