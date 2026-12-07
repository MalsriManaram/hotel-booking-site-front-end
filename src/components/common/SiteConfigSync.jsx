import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { useGetSiteContentQuery } from "@/lib/api";
import { setExchangeRates } from "@/lib/features/currencySlice";

/**
 * Mounted once at the app root to hydrate DB-configured currency exchange rates
 * into Redux without subscribing inside every individual HotelCard.
 */
const SiteConfigSync = () => {
  const dispatch = useDispatch();
  const { data: siteContent } = useGetSiteContentQuery();

  useEffect(() => {
    if (siteContent?.exchangeRates?.length > 0) {
      dispatch(setExchangeRates(siteContent.exchangeRates));
    }
  }, [siteContent?.exchangeRates, dispatch]);

  return null;
};

export default SiteConfigSync;
