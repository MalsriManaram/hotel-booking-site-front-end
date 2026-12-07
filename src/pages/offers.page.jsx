import { useState } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import { Award, Check, Copy, Gift, Sparkles, Tag } from "lucide-react";
import { toast } from "sonner";
import { useGetOffersQuery, useGetSiteContentQuery } from "@/lib/api";
import {
  DEFAULT_CURATED_PACKAGES,
  DEFAULT_LOYALTY_CONFIG,
} from "@/lib/defaultSiteContent";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

const THEME_STYLES = {
  obsidian: "from-neutral-950 to-neutral-900 text-white border-amber-400/40",
  gold: "from-amber-500 to-amber-600 text-neutral-950 border-amber-700/30",
  charcoal: "from-neutral-900 to-stone-800 text-white border-amber-400/30",
};

function formatOfferCondition(offer) {
  const parts = [];
  if (offer.minNights && offer.minNights > 1) {
    parts.push(`Minimum ${offer.minNights}-night stay`);
  } else {
    parts.push("No minimum nights");
  }
  if (offer.allowedRoomTypes?.length > 0) {
    parts.push(
      `${offer.allowedRoomTypes
        .map((r) => r.charAt(0).toUpperCase() + r.slice(1))
        .join(" & ")} rooms`
    );
  } else {
    parts.push("Any room category");
  }
  if (offer.validUntil) {
    parts.push(`Valid until ${new Date(offer.validUntil).toLocaleDateString()}`);
  }
  return parts.join(" • ");
}

const OffersPage = () => {
  const [copiedCode, setCopiedCode] = useState("");
  const { data, isLoading } = useGetOffersQuery();
  const { data: siteContent, isLoading: loadingSiteContent } =
    useGetSiteContentQuery();
  const offers = data?.offers || [];
  const platformOffers = offers.filter((o) => o.scope !== "hotel");
  const hotelOffers = offers.filter((o) => o.scope === "hotel");
  const curatedPackages =
    siteContent?.curatedPackages?.length > 0
      ? siteContent.curatedPackages
      : DEFAULT_CURATED_PACKAGES;
  const loyaltyConfig = siteContent?.loyalty || DEFAULT_LOYALTY_CONFIG;
  const loyaltyTiers =
    loyaltyConfig.tiers?.length > 0
      ? loyaltyConfig.tiers
      : DEFAULT_LOYALTY_CONFIG.tiers;
  const pointsPerUsd =
    Number(loyaltyConfig.pointsPerUsd) || DEFAULT_LOYALTY_CONFIG.pointsPerUsd;

  const handleCopy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success(
        `Copied promo code ${code}! Apply it inside any Booking Dialog.`
      );
      setTimeout(() => setCopiedCode(""), 3000);
    } catch {
      toast.info(`Use promo code: ${code}`);
    }
  };

  return (
    <main className="min-h-screen pb-16">
      <section className="bg-neutral-950 text-white py-16 px-4 md:px-8 border-b border-amber-500/20">
        <div className="max-w-7xl mx-auto space-y-4">
          <span className="text-xs uppercase tracking-[0.22em] text-amber-400 font-semibold flex items-center gap-2">
            <Gift className="h-4 w-4" /> Seasonal Privileges & Rewards
          </span>
          <h1 className="font-display text-4xl md:text-6xl font-bold">
            Exclusive Offers & Member Perks
          </h1>
          <p className="text-neutral-300 max-w-2xl text-sm md:text-base leading-relaxed">
            Copy any active StayLux privilege code below and apply it directly
            at checkout for instant savings on your next reservation.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-10 space-y-14">
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-3xl font-bold flex items-center gap-2">
              <Tag className="h-6 w-6 text-amber-600" /> StayLux Platform Privileges
            </h2>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-64 w-full rounded-3xl" />
              ))}
            </div>
          ) : platformOffers.length === 0 ? (
            <Card className="rounded-3xl p-10 text-center bg-white border-dashed">
              <p className="text-neutral-600 font-medium">
                No active platform promo codes right now—check back soon for seasonal privileges!
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {platformOffers.map((v, idx) => {
                const isCopied = copiedCode === v.code;
                const isLight = v.theme === "gold";
                const accentClass =
                  THEME_STYLES[v.theme] || THEME_STYLES.obsidian;

                return (
                  <motion.div
                    key={v._id || v.code}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: idx * 0.06 }}
                  >
                    <div
                      className={`rounded-3xl bg-gradient-to-br ${accentClass} border p-6 shadow-lg h-full flex flex-col justify-between space-y-6 relative overflow-hidden`}
                    >
                      <div className="space-y-2">
                        <span
                          className={`inline-block text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full ${
                            isLight
                              ? "bg-neutral-950 text-amber-400"
                              : "bg-amber-400 text-neutral-950"
                          }`}
                        >
                          {v.discountPercent}% OFF
                        </span>
                        <h3 className="font-display text-2xl font-bold pt-1">
                          {v.title}
                        </h3>
                        {v.subtitle && (
                          <p
                            className={`text-sm leading-relaxed ${
                              isLight ? "text-neutral-900" : "text-neutral-300"
                            }`}
                          >
                            {v.subtitle}
                          </p>
                        )}
                      </div>

                      <div className="space-y-3 pt-4 border-t border-dashed border-current/20">
                        <p
                          className={`text-xs ${
                            isLight ? "text-neutral-800" : "text-neutral-400"
                          }`}
                        >
                          {formatOfferCondition(v)}
                        </p>

                        <div className="flex items-center justify-between gap-2 bg-black/15 backdrop-blur-xs rounded-xl px-3.5 py-2.5">
                          <span className="font-mono font-bold tracking-wider text-sm">
                            {v.code}
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleCopy(v.code)}
                            className={
                              isLight
                                ? "bg-neutral-950 hover:bg-neutral-800 text-white gap-1.5 h-8"
                                : "bg-white hover:bg-neutral-100 text-neutral-950 gap-1.5 h-8 font-semibold"
                            }
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Copy Code
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

        {hotelOffers.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-3xl font-bold flex items-center gap-2">
                <Gift className="h-6 w-6 text-amber-600" /> Exclusive Hotel
                Partner Deals
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {hotelOffers.map((v) => {
                const isCopied = copiedCode === v.code;
                const hotelObj = v.hotelId;
                return (
                  <Card
                    key={v._id || v.code}
                    className="rounded-3xl bg-white border border-neutral-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                  >
                    <CardContent className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Badge className="bg-amber-500 text-neutral-950 font-bold hover:bg-amber-500">
                            {v.discountPercent}% OFF
                          </Badge>
                          <Badge variant="outline" className="text-[11px] truncate max-w-[180px]">
                            {hotelObj?.name || "Partner Hotel"}
                          </Badge>
                        </div>
                        <h3 className="font-display text-xl font-bold">
                          {v.title}
                        </h3>
                        {v.subtitle && (
                          <p className="text-xs text-neutral-600">{v.subtitle}</p>
                        )}
                        <p className="text-[11px] text-muted-foreground">
                          {formatOfferCondition(v)}
                        </p>
                      </div>

                      <div className="space-y-2 pt-3 border-t">
                        <div className="flex items-center justify-between gap-2 bg-neutral-100 rounded-xl px-3 py-2">
                          <span className="font-mono font-bold text-sm">
                            {v.code}
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleCopy(v.code)}
                            className="h-7 text-xs gap-1"
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy
                              </>
                            )}
                          </Button>
                        </div>
                        {hotelObj?._id && (
                          <Button
                            asChild
                            size="sm"
                            className="w-full bg-neutral-950 hover:bg-neutral-800 text-white"
                          >
                            <Link to={`/hotels/${hotelObj._id}`}>
                              View &amp; Book {hotelObj.name}
                            </Link>
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>
        )}

        {(loadingSiteContent || curatedPackages.length > 0) && (
          <section className="space-y-5">
            <h2 className="font-display text-3xl font-bold flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-amber-600" /> Curated Stay
              Experiences
            </h2>
            {loadingSiteContent ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-64 w-full rounded-3xl" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {curatedPackages.map((pkg) => (
                  <Card
                    key={pkg.title}
                    className="rounded-3xl bg-white shadow-sm hover:shadow-lg transition-shadow h-full flex flex-col"
                  >
                    <CardContent className="p-6 flex-1 flex flex-col justify-between space-y-5">
                      <div className="space-y-3">
                        {pkg.tag && (
                          <Badge
                            variant="secondary"
                            className="bg-amber-50 text-amber-900 border border-amber-200"
                          >
                            {pkg.tag}
                          </Badge>
                        )}
                        <h3 className="font-display text-2xl font-bold">
                          {pkg.title}
                        </h3>
                        <ul className="space-y-2 text-sm text-neutral-600 pt-1">
                          {(pkg.perks || []).map((perk, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{perk}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <Button
                        asChild
                        variant="outline"
                        className="w-full rounded-xl"
                      >
                        <Link to={pkg.ctaLink || "/hotels"}>
                          Browse Matching Hotels
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}

        {(loadingSiteContent || loyaltyTiers.length > 0) && (
          <section className="rounded-3xl bg-white border border-neutral-200 p-8 md:p-10 space-y-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-xs uppercase tracking-[0.2em] text-amber-600 font-semibold">
                  Earn {pointsPerUsd} Points Per $1 USD (Admin-Confirmed Stays)
                </span>
                <h2 className="font-display text-3xl font-bold mt-1 flex items-center gap-2">
                  <Award className="h-6 w-6 text-amber-600" /> StayLux Loyalty
                  Tiers
                </h2>
              </div>
              <Button
                asChild
                className="bg-neutral-950 hover:bg-neutral-800 text-white"
              >
                <Link to="/account">Check My Tier &amp; Points</Link>
              </Button>
            </div>

            {loadingSiteContent ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="h-28 w-full rounded-2xl" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {loyaltyTiers.map((t) => (
                  <div
                    key={t.name}
                    className="rounded-2xl bg-neutral-50 border border-neutral-200 p-5 space-y-1.5"
                  >
                    <p className="text-xs font-mono font-semibold text-amber-700">
                      {t.pointsLabel ||
                        (t.maxPoints
                          ? `${Number(t.minPoints).toLocaleString()} – ${Number(
                              t.maxPoints
                            ).toLocaleString()} pts`
                          : `${Number(t.minPoints).toLocaleString()}+ pts`)}
                    </p>
                    <h3 className="font-bold text-base text-neutral-950">
                      {t.name}
                    </h3>
                    <p className="text-xs text-neutral-600 leading-relaxed">
                      {t.highlight}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
};

export default OffersPage;
