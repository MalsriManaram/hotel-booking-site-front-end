import { useState } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import { ArrowRight, Calendar, Compass, MapPin, Sparkles } from "lucide-react";
import { useGetDestinationsQuery, useGetHotelsQuery } from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

const FALLBACK_DEST_IMAGE = "/assets/hero/hero.jpg";

const DestinationsPage = () => {
  const { data: destData, isLoading } = useGetDestinationsQuery();
  const { data: hotels = [] } = useGetHotelsQuery();
  const { formatPrice } = useCurrency();
  const [expandedId, setExpandedId] = useState(null);

  const destinations = destData?.destinations || [];

  const getDestinationStats = (filterKey, city) => {
    const matches = hotels.filter(
      (h) =>
        h.location?.toLowerCase().includes(city.split(" ")[0].toLowerCase()) ||
        h.location?.toLowerCase().includes(filterKey.toLowerCase())
    );
    const minPrice =
      matches.length > 0
        ? Math.min(...matches.map((m) => Number(m.price) || 9999))
        : null;
    return { count: matches.length, minPrice };
  };

  return (
    <main className="min-h-screen pb-16">
      <section className="bg-neutral-950 text-white py-16 px-4 md:px-8 border-b border-amber-500/20">
        <div className="max-w-7xl mx-auto space-y-4">
          <span className="text-xs uppercase tracking-[0.22em] text-amber-400 font-semibold flex items-center gap-2">
            <Compass className="h-4 w-4" /> Curated World Dossiers
          </span>
          <h1 className="font-display text-4xl md:text-6xl font-bold">
            Iconic Destinations & Insider Guides
          </h1>
          <p className="text-neutral-300 max-w-2xl text-sm md:text-base leading-relaxed">
            Hand-selected cities where architectural heritage meets effortless
            modern hospitality. Explore insider highlights and jump straight to
            verified StayLux properties in each region.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 md:px-8 pt-10 space-y-8">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-96 w-full rounded-3xl" />
            ))}
          </div>
        ) : destinations.length === 0 ? (
          <Card className="rounded-3xl p-12 text-center bg-white border-dashed">
            <p className="text-neutral-600 font-medium">
              Destination guides are being updated. Browse all hotels in the meantime!
            </p>
            <Button asChild className="mt-4">
              <Link to="/hotels">Explore All Hotels</Link>
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {destinations.map((dest, idx) => {
              const key = dest._id || dest.city;
              const stats = getDestinationStats(dest.filterKey, dest.city);
              const isExpanded =
                expandedId === null ? idx === 0 : expandedId === key;

              return (
                <motion.div
                  key={key}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: idx * 0.05 }}
                >
                  <Card className="rounded-3xl overflow-hidden bg-white shadow-sm hover:shadow-xl transition-all h-full flex flex-col">
                    <div className="relative h-56 overflow-hidden bg-neutral-100">
                      <img
                        src={dest.image || FALLBACK_DEST_IMAGE}
                        alt={`${dest.city}, ${dest.country}`}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_DEST_IMAGE;
                        }}
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                      {dest.vibe && (
                        <div className="absolute top-4 left-4">
                          <Badge className="bg-neutral-950/85 text-amber-300 border-none">
                            {dest.vibe}
                          </Badge>
                        </div>
                      )}
                      <div className="absolute bottom-4 left-4 right-4 text-white flex items-end justify-between">
                        <div>
                          <p className="text-xs uppercase tracking-wider text-neutral-300 flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-amber-400" />
                            {dest.country}
                          </p>
                          <h2 className="font-display text-3xl font-bold">
                            {dest.city}
                          </h2>
                        </div>
                        {stats.minPrice && (
                          <div className="text-right">
                            <span className="text-[11px] text-neutral-300 block">
                              From
                            </span>
                            <span className="text-sm font-bold text-amber-300">
                              {formatPrice(stats.minPrice)}/nt
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <CardContent className="p-6 flex-1 flex flex-col justify-between space-y-5">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs text-neutral-500">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-amber-600" />
                            Best: {dest.bestSeason || "Year-round"}
                          </span>
                          {stats.count > 0 && (
                            <span className="font-semibold text-neutral-800">
                              {stats.count}{" "}
                              {stats.count === 1 ? "Property" : "Properties"}
                            </span>
                          )}
                        </div>

                        <p className="text-sm text-neutral-600 leading-relaxed">
                          {dest.summary}
                        </p>

                        {dest.highlights?.length > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedId(isExpanded ? "__none__" : key)
                              }
                              className="text-xs font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              {isExpanded
                                ? "Hide Curated Highlights"
                                : "View Curated Highlights"}
                            </button>

                            {isExpanded && (
                              <ul className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3.5 space-y-1.5 text-xs text-neutral-800">
                                {dest.highlights.map((item, i) => (
                                  <li key={i} className="leading-relaxed">
                                    • <strong>Day {i + 1}:</strong> {item}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </>
                        )}
                      </div>

                      <Button
                        asChild
                        className="w-full bg-neutral-950 hover:bg-neutral-800 text-white gap-2 rounded-xl"
                      >
                        <Link
                          to={`/hotels?destination=${encodeURIComponent(
                            dest.filterKey
                          )}`}
                        >
                          Explore {dest.city} Stays
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
};

export default DestinationsPage;
