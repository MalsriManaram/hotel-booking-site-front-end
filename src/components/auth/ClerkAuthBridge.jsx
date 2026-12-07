import { useEffect } from "react";
import { useAuth } from "@clerk/clerk-react";
import { registerClerkTokenGetter } from "@/lib/api";

export default function ClerkAuthBridge() {
  const { getToken } = useAuth();
  useEffect(() => {
    registerClerkTokenGetter(getToken);
    return () => registerClerkTokenGetter(null);
  }, [getToken]);
  return null;
}
