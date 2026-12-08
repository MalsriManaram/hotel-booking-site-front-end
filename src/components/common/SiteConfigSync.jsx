import { useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import { useUser } from "@clerk/clerk-react";
import { useClaimUserRoleMutation, useGetSiteContentQuery } from "@/lib/api";
import { setExchangeRates } from "@/lib/features/currencySlice";

/**
 * Mounted once at the app root to:
 * 1) Hydrate DB-configured currency exchange rates into Redux.
 * 2) Automatically stamp `publicMetadata.role = "user"` on newly registered
 *    Traveler accounts so normal users are cleanly locked as travelers without
 *    any manual Clerk Dashboard edits.
 */
const SiteConfigSync = () => {
  const dispatch = useDispatch();
  const { data: siteContent } = useGetSiteContentQuery();
  const { user, isLoaded, isSignedIn } = useUser();
  const [claimUserRole] = useClaimUserRoleMutation();
  const claimedUserIdRef = useRef(null);

  useEffect(() => {
    if (siteContent?.exchangeRates?.length > 0) {
      dispatch(setExchangeRates(siteContent.exchangeRates));
    }
  }, [siteContent?.exchangeRates, dispatch]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user) return;
    if (user.publicMetadata?.role) return;
    if (user.unsafeMetadata?.intendedRole === "hotel_partner") return;

    const path =
      typeof window !== "undefined" ? window.location.pathname : "";
    if (
      path.startsWith("/partner/onboarding") ||
      path.startsWith("/partner/sign-up") ||
      path.startsWith("/partner/sign-in")
    ) {
      return;
    }

    if (claimedUserIdRef.current === user.id) return;
    claimedUserIdRef.current = user.id;

    claimUserRole()
      .unwrap()
      .then(() => user.reload().catch(() => {}))
      .catch(() => {
        // Non-blocking; backend defaults missing roles to "user" anyway
      });
  }, [isLoaded, isSignedIn, user, claimUserRole]);

  return null;
};

export default SiteConfigSync;
