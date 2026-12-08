import { useState } from "react";
import { Link } from "react-router";
import { useClerk, useUser } from "@clerk/clerk-react";
import { toast } from "sonner";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import ProfileCoverImage from "/assets/hero/hero.jpg";
import { motion } from "framer-motion";
import { Award, CalendarCheck, Heart, ShieldAlert, Trash2 } from "lucide-react";
import MyBookings from "@/components/bookings/MyBookings";
import HotelCard from "@/components/hotels/HotelCard";
import {
  AccountProfileSkeleton,
  CardsGridSkeleton,
} from "@/components/common/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetWishlistQuery,
  useGetBookingsbyUserIdQuery,
  useGetOffersQuery,
  useGetSiteContentQuery,
  useDeleteMyGuestAccountMutation,
} from "@/lib/api";
import { resolveLoyaltyProgress } from "@/lib/loyalty";

const AccountPage = () => {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const [profileHovered, setProfileHovered] = useState(false);
  const [activeTab, setActiveTab] = useState("bookings");
  const [deleteMyAccount, { isLoading: isDeletingAccount }] =
    useDeleteMyGuestAccountMutation();

  const { data: wishlistData, isLoading: loadingWishlist } =
    useGetWishlistQuery(undefined, {
      skip: !user?.id,
    });
  const { data: bookingData, isLoading: loadingBookings } =
    useGetBookingsbyUserIdQuery(user?.id, {
      skip: !user?.id,
    });
  const { data: offersData, isLoading: loadingOffers } = useGetOffersQuery();
  const { data: siteContent, isLoading: loadingSiteContent } =
    useGetSiteContentQuery();

  if (!isLoaded) {
    return <AccountProfileSkeleton />;
  }
  const activeOffers = offersData?.offers || [];

  const savedHotels = wishlistData?.hotels || [];
  const bookings = bookingData?.bookings || [];

  // Calculate StayLux Loyalty Points strictly from Admin-confirmed bookings (10 pts per USD)
  const confirmedStays = bookings.filter(
    (b) =>
      b.adminConfirmed === true &&
      b.status !== "Canceled" &&
      b.status !== "No_Show" &&
      b.status !== "Expired"
  );
  const pendingStays = bookings.filter(
    (b) =>
      !b.adminConfirmed &&
      b.status !== "Canceled" &&
      b.status !== "No_Show" &&
      b.status !== "Expired"
  );
  const totalSpentUsd = confirmedStays.reduce(
    (sum, b) => sum + (Number(b.finalAmount ?? b.payment) || 0),
    0
  );
  const pendingSpentUsd = pendingStays.reduce(
    (sum, b) => sum + (Number(b.finalAmount ?? b.payment) || 0),
    0
  );
  const { pointsPerUsd, points: loyaltyPoints, tier: loyaltyTier } =
    resolveLoyaltyProgress(totalSpentUsd, siteContent?.loyalty);
  const pendingPoints = Math.round(pendingSpentUsd * pointsPerUsd);

  return (
    <motion.main
      initial={{ opacity: 0, y: -30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="min-h-screen pb-16"
    >
      {/* Profile Cover Banner */}
      <div>
        <div className="relative w-full h-64 md:h-72 flex flex-col items-center overflow-hidden">
          <h1 className="text-3xl md:text-4xl uppercase mt-20 text-white font-bold z-10 drop-shadow">
            My Account
          </h1>
          <img
            src={ProfileCoverImage}
            alt="Profile Cover"
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-300 ${
              profileHovered ? "scale-110 blur-sm" : ""
            }`}
          />
          <div className="absolute inset-0 bg-black/30" />
        </div>

        {/* Avatar & Loyalty Badge */}
        <div className="mt-[-64px] md:mt-[-88px] relative z-10 flex flex-col items-center px-4">
          <Dialog>
            <div
              className="flex flex-col items-center transition-transform hover:scale-105"
              onMouseEnter={() => setProfileHovered(true)}
              onMouseLeave={() => setProfileHovered(false)}
            >
              <DialogTrigger>
                <Avatar className="w-32 h-32 md:w-40 md:h-40 border-4 border-white shadow-lg cursor-pointer">
                  <AvatarImage src={user?.imageUrl} alt={user?.fullName} />
                  <AvatarFallback>{user?.fullName?.charAt(0)}</AvatarFallback>
                </Avatar>
              </DialogTrigger>
              <h2 className="text-2xl md:text-3xl font-bold mt-2">
                {user?.fullName}
              </h2>
              <p className="text-muted-foreground text-sm md:text-base">
                {user?.emailAddresses?.[0]?.emailAddress}
              </p>
              {loadingBookings || loadingSiteContent ? (
                <Skeleton className="mt-2 h-6 w-40 rounded-full" />
              ) : (
                <Badge className={`mt-2 px-3 py-1 ${loyaltyTier.color}`}>
                  {loyaltyTier.name} • {loyaltyPoints.toLocaleString()} pts
                </Badge>
              )}
            </div>

            <DialogContent className="bg-transparent shadow-none border-none p-0 w-fit h-fit text-white">
              <Avatar className="w-60 h-60 border-4 border-white mx-auto">
                <AvatarImage src={user?.imageUrl} alt={user?.fullName} />
                <AvatarFallback className="text-4xl">
                  {user?.fullName?.charAt(0)}
                </AvatarFallback>
              </Avatar>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="max-w-6xl mx-auto px-4 mt-8">
        <div className="flex flex-wrap gap-2 border-b pb-3 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("bookings")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === "bookings"
                ? "bg-black text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            <CalendarCheck className="h-4 w-4" />
            My Bookings ({bookings.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("wishlist")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === "wishlist"
                ? "bg-black text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            <Heart className="h-4 w-4" />
            Saved Wishlist ({savedHotels.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("loyalty")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === "loyalty"
                ? "bg-black text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            <Award className="h-4 w-4" />
            StayLux Rewards
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("privacy")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === "privacy"
                ? "bg-black text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            <ShieldAlert className="h-4 w-4" />
            Privacy &amp; Profile
          </button>
        </div>

        {/* Tab Contents */}
        {activeTab === "bookings" && <MyBookings />}

        {activeTab === "wishlist" && (
          <div>
            {loadingWishlist ? (
              <CardsGridSkeleton count={3} columns={3} heightClass="h-64" />
            ) : savedHotels.length === 0 ? (
              <Card className="rounded-2xl p-10 text-center bg-gray-50/70 border-dashed">
                <p className="text-lg font-medium text-gray-700">
                  Your wishlist is empty.
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Tap the heart icon on any hotel card or property page to save it for later!
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedHotels.map((hotel) => (
                  <HotelCard
                    key={hotel._id}
                    hotel={hotel}
                    isSaved={true}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "loyalty" && (
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="rounded-2xl bg-gradient-to-br from-neutral-900 to-neutral-800 text-white">
              <CardContent className="p-6 space-y-4">
                <p className="text-xs uppercase tracking-wider text-amber-400 font-semibold">
                  StayLux Loyalty Program
                </p>
                <h3 className="text-3xl font-bold">{loyaltyTier.name}</h3>
                <p className="text-sm text-gray-300">
                  You have earned{" "}
                  <strong className="text-white">
                    {loyaltyPoints.toLocaleString()} points
                  </strong>{" "}
                  across {confirmedStays.length} admin-confirmed stay
                  {confirmedStays.length === 1 ? "" : "s"}.
                </p>
                {pendingPoints > 0 && (
                  <p className="text-xs text-amber-300 bg-white/10 rounded-xl px-3 py-2">
                    +{pendingPoints.toLocaleString()} pts pending across{" "}
                    {pendingStays.length} booking
                    {pendingStays.length === 1 ? "" : "s"} — your membership
                    tier updates automatically once StayLux Admin confirms your
                    booking.
                  </p>
                )}
                {loyaltyTier.next && (
                  <div className="space-y-1.5 pt-2">
                    <div className="flex justify-between text-xs text-gray-300">
                      <span>Progress to next tier</span>
                      <span>
                        {loyaltyPoints.toLocaleString()} /{" "}
                        {loyaltyTier.next.toLocaleString()} pts
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-white/20 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((loyaltyPoints / loyaltyTier.next) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-2xl">
              <CardContent className="p-6 space-y-3">
                <h3 className="text-lg font-bold">Member Exclusive Promo Codes</h3>
                <p className="text-sm text-muted-foreground">
                  Apply these codes inside any hotel Booking Dialog:
                </p>
                <div className="space-y-2 text-sm">
                  {loadingOffers ? (
                    <div className="space-y-2">
                      <Skeleton className="h-11 w-full rounded-xl" />
                      <Skeleton className="h-11 w-full rounded-xl" />
                    </div>
                  ) : activeOffers.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No active promo codes right now.
                    </p>
                  ) : (
                    activeOffers.map((offer) => (
                      <div
                        key={offer._id || offer.code}
                        className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex justify-between items-center gap-2"
                      >
                        <span>
                          <strong>{offer.code}</strong> — {offer.discountPercent}% off{" "}
                          {offer.title ? `(${offer.title})` : ""}
                        </span>
                        <Badge variant="secondary">Active</Badge>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "privacy" && (
          <Card className="rounded-2xl border-red-200 bg-white max-w-2xl">
            <CardContent className="p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-red-900 flex items-center gap-2">
                  <Trash2 className="h-5 w-5 text-red-600" />
                  Delete My StayLux Profile
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  Deleting your profile permanently removes your login account,
                  saved wishlist, and anonymizes personal contact details from
                  past booking &amp; review records in accordance with our{" "}
                  <Link
                    to="/privacy-policy"
                    className="underline font-medium text-neutral-900"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                  <strong>Safety Check:</strong> Accounts with active upcoming
                  confirmed stays or pending bank refunds cannot be deleted
                  until those stays or refunds are completed.
                </p>
              </div>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="destructive"
                    disabled={isDeletingAccount}
                    className="gap-2"
                  >
                    <Trash2 className="h-4 w-4" />
                    {isDeletingAccount
                      ? "Deleting Profile..."
                      : "Permanently Delete My Profile"}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Permanently delete your StayLux profile?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. Any unpaid booking holds
                      will be canceled, your wishlist deleted, your personal
                      data anonymized, and your Clerk sign-in permanently
                      removed.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep My Profile</AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-red-600 hover:bg-red-700"
                      onClick={async () => {
                        try {
                          const res = await deleteMyAccount().unwrap();
                          toast.success(
                            res.message || "Profile permanently deleted"
                          );
                          await signOut({ redirectUrl: "/" });
                        } catch (err) {
                          toast.error(
                            err?.data?.message ||
                              "Could not delete profile right now"
                          );
                        }
                      }}
                    >
                      Yes, Delete Permanently
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        )}
      </div>
    </motion.main>
  );
};

export default AccountPage;
