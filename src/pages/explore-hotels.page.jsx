import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { useUser } from "@clerk/clerk-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  CornerDownLeft,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Star,
  Wand2,
  X,
} from "lucide-react";
import HotelCard from "@/components/hotels/HotelCard";
import PriceRangeFilter from "@/components/hotels/PriceRangeFilter";
import RatingFilter from "@/components/hotels/RatingFilter";
import {
  useGetHotelsQuery,
  useGetHotelsForSearchQueryQuery,
  useGetHotelFiltersQuery,
  useGetWishlistQuery,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { buildLocationLookup, parseHotelQuery } from "@/lib/parseHotelQuery";
import { resolveHotelFilters } from "@/lib/hotelFiltersFallback";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const roundDown = (v, s) => Math.floor(v / s) * s;
const roundUp = (v, s) => Math.ceil(v / s) * s;

const ExploreHotelsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isSignedIn } = useUser();
  const { formatPrice } = useCurrency();
  const composerRef = useRef(null);

  // Search composer
  const [draftQuery, setDraftQuery] = useState(searchParams.get("q") || "");
  const [semanticQuery, setSemanticQuery] = useState(searchParams.get("q") || "");
  const [aiSummary, setAiSummary] = useState(null);

  // Filters (USD values)
  const [selectedLocation, setSelectedLocation] = useState(
    searchParams.get("destination") || "ALL"
  );
  const [priceRange, setPriceRange] = useState(null);
  const [minRating, setMinRating] = useState(searchParams.get("rating") || "");
  const [selectedAmenities, setSelectedAmenities] = useState([]);
  const [sortBy, setSortBy] = useState("ai_match");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const dest = searchParams.get("destination");
    if (dest) setSelectedLocation(dest);
  }, [searchParams]);

  // Catalog-wide data for bounds, histogram, rating counts, amenities, intents and place lookup
  const { data: allHotels } = useGetHotelsQuery();
  const { data: filtersData, isLoading: loadingFilters } =
    useGetHotelFiltersQuery();
  const {
    locations,
    amenityCounts: amenityOptions,
    amenities: amenityNames,
    suggestedIntents,
  } = resolveHotelFilters(filtersData, allHotels);

  const hotelsForBounds = useMemo(
    () => (Array.isArray(allHotels) ? allHotels : []),
    [allHotels]
  );
  const allPrices = useMemo(
    () => hotelsForBounds.map((h) => Number(h.price) || 0).filter((p) => p > 0),
    [hotelsForBounds]
  );
  const allRatings = useMemo(
    () => hotelsForBounds.map((h) => Number(h.rating) || 0),
    [hotelsForBounds]
  );
  const locationLookup = useMemo(
    () => buildLocationLookup(hotelsForBounds),
    [hotelsForBounds]
  );

  const bounds = useMemo(() => {
    if (allPrices.length === 0) return [50, 500];
    const lo = roundDown(Math.min(...allPrices), 10);
    const hi = roundUp(Math.max(...allPrices), 10);
    return hi - lo < 50 ? [lo, lo + 50] : [lo, hi];
  }, [allPrices]);

  // Apply ?maxPrice= once bounds are known
  useEffect(() => {
    const qMax = Number(searchParams.get("maxPrice"));
    if (qMax && allPrices.length > 0 && priceRange === null) {
      setPriceRange([bounds[0], Math.min(bounds[1], Math.max(bounds[0] + 10, qMax))]);
    }
  }, [bounds, allPrices.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const effectiveRange = priceRange || bounds;
  const priceMin = effectiveRange[0] > bounds[0] ? effectiveRange[0] : undefined;
  const priceMax = effectiveRange[1] < bounds[1] ? effectiveRange[1] : undefined;

  const { data: wishlistData } = useGetWishlistQuery(undefined, { skip: !isSignedIn });
  const savedIds = new Set(wishlistData?.hotelIds || []);

  const { data: results, isLoading, isFetching } = useGetHotelsForSearchQueryQuery({
    query: semanticQuery || undefined,
    description: semanticQuery || undefined,
    location: selectedLocation === "ALL" ? undefined : selectedLocation,
    price: priceMax,
    minPrice: priceMin,
    rating: minRating ? Number(minRating) : undefined,
    amenities: selectedAmenities,
    sortBy,
  });
  const hotelsList = results?.data || results || [];

  // --- AI search: interpret the request, push constraints into visible filters ---
  const runAiSearch = (text) => {
    const input = (text ?? draftQuery).trim();
    if (!input) {
      toast.info("Describe the stay you have in mind, or pick a suggested request below.");
      composerRef.current?.focus();
      return;
    }

    const parsed = parseHotelQuery(input, locationLookup, amenityNames || []);
    const applied = [];

    if (parsed.location) {
      setSelectedLocation(parsed.location);
      applied.push(`Destination: ${parsed.matchedPlace || parsed.location}`);
    }
    if (parsed.maxPrice || parsed.minPrice) {
      const lo = parsed.minPrice ? Math.max(bounds[0], Math.min(parsed.minPrice, bounds[1] - 10)) : bounds[0];
      const hi = parsed.maxPrice ? Math.min(bounds[1], Math.max(parsed.maxPrice, lo + 10)) : bounds[1];
      setPriceRange([lo, hi]);
      applied.push(
        parsed.maxPrice && parsed.minPrice
          ? `Price: ${formatPrice(lo)}–${formatPrice(hi)}`
          : parsed.maxPrice
          ? `Up to ${formatPrice(hi)}`
          : `From ${formatPrice(lo)}`
      );
    }
    if (parsed.minRating) {
      // Snap to the nearest tier the sidebar offers
      const tiers = [4.9, 4.8, 4.5, 4.0];
      const snapped = tiers.find((t) => parsed.minRating >= t) ?? 4.0;
      setMinRating(snapped.toFixed(1));
      applied.push(`Rating ${snapped.toFixed(1)}+`);
    }
    if (parsed.amenities.length) {
      setSelectedAmenities((prev) => Array.from(new Set([...prev, ...parsed.amenities])));
      applied.push(...parsed.amenities);
    }

    setSemanticQuery(parsed.vibeText);
    setDraftQuery(input);
    setAiSummary({ applied, vibe: parsed.vibeText, original: input });
    setSortBy("ai_match");
    setSearchParams(input ? { q: input } : {});
  };

  const handleComposerKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      runAiSearch();
    }
  };

  const toggleAmenity = (am) =>
    setSelectedAmenities((prev) =>
      prev.includes(am) ? prev.filter((x) => x !== am) : [...prev, am]
    );

  const handleClearAll = () => {
    setDraftQuery("");
    setSemanticQuery("");
    setAiSummary(null);
    setSelectedLocation("ALL");
    setPriceRange(null);
    setMinRating("");
    setSelectedAmenities([]);
    setSortBy("ai_match");
    setSearchParams({});
  };

  // Removable chips derived from the current filter state
  const chips = [];
  if (semanticQuery) chips.push({ key: "vibe", icon: Sparkles, label: `“${semanticQuery}”`, clear: () => setSemanticQuery("") });
  if (selectedLocation !== "ALL") chips.push({ key: "loc", icon: MapPin, label: selectedLocation, clear: () => setSelectedLocation("ALL") });
  if (priceMin || priceMax)
    chips.push({
      key: "price",
      label: `${formatPrice(effectiveRange[0])} – ${formatPrice(effectiveRange[1])}`,
      clear: () => setPriceRange(null),
    });
  if (minRating) chips.push({ key: "rating", icon: Star, label: `${minRating}+ rating`, clear: () => setMinRating("") });
  selectedAmenities.forEach((am) =>
    chips.push({ key: `am-${am}`, label: am, clear: () => toggleAmenity(am) })
  );
  const hasFilters = chips.length > 0;

  const filterPanel = (
    <div className="space-y-7">
      {/* Destination */}
      <div className="space-y-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
          Destination
        </label>
        <div className="flex flex-wrap gap-1.5">
          {loadingFilters && !locations ? (
            [...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-7 w-16 rounded-full" />
            ))
          ) : Array.isArray(locations) && locations.length > 0 ? (
            locations.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setSelectedLocation(loc)}
                className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
                  selectedLocation === loc
                    ? "bg-neutral-950 text-amber-300 border-neutral-950"
                    : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
                }`}
              >
                {loc === "ALL" ? "Anywhere" : loc}
              </button>
            ))
          ) : null}
        </div>
      </div>

      <PriceRangeFilter
        prices={allPrices}
        bounds={bounds}
        value={effectiveRange}
        onChange={setPriceRange}
      />

      <RatingFilter ratings={allRatings} value={minRating} onChange={setMinRating} />

      {/* Amenities (DB-driven from live hotel catalog) */}
      <div className="space-y-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
          Amenities
        </label>
        <div className="space-y-1.5">
          {loadingFilters && !amenityOptions ? (
            [...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-5 w-full rounded" />
            ))
          ) : Array.isArray(amenityOptions) && amenityOptions.length > 0 ? (
            amenityOptions.map(({ name: am, count }) => (
              <label
                key={am}
                className="flex items-center justify-between gap-2 text-sm text-neutral-700 cursor-pointer select-none"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={selectedAmenities.includes(am)}
                    onChange={() => toggleAmenity(am)}
                    className="rounded border-neutral-300 accent-neutral-950 h-4 w-4 shrink-0"
                  />
                  <span className="truncate">{am}</span>
                </span>
                {count > 0 && (
                  <span className="text-[11px] text-neutral-400 shrink-0">
                    {count}
                  </span>
                )}
              </label>
            ))
          ) : null}
        </div>
      </div>
    </div>
  );

  return (
    <main className="min-h-screen pb-16">
      {/* Header with AI request composer */}
      <section className="bg-neutral-950 text-white pt-12 pb-10 px-4 md:px-8 border-b border-amber-500/20">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-5 gap-8 items-end">
          <div className="lg:col-span-2 space-y-3">
            <span className="text-xs uppercase tracking-[0.22em] text-amber-400 font-semibold">
              Global Collection
            </span>
            <h1 className="font-display text-4xl md:text-6xl font-bold leading-[1.05]">
              Tell us the stay. We set the filters.
            </h1>
            <p className="text-neutral-400 text-sm md:text-base max-w-md">
              Write your request in plain words — destination, budget, rating, amenities and mood.
              AI Search reads it, fills the filters for you, and ranks hotels by how well they match.
            </p>
          </div>

          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-sm p-3 focus-within:border-amber-400/60 transition-colors">
              <div className="flex items-center gap-2 px-1 pb-2 text-[11px] uppercase tracking-wider text-neutral-400 font-semibold">
                <Wand2 className="h-3.5 w-3.5 text-amber-400" />
                Describe your stay
              </div>
              <textarea
                ref={composerRef}
                rows={2}
                value={draftQuery}
                onChange={(e) => setDraftQuery(e.target.value)}
                onKeyDown={handleComposerKey}
                placeholder={
                  suggestedIntents?.[0]?.prompt
                    ? `e.g. ${suggestedIntents[0].prompt}`
                    : "Describe destination, budget, rating, amenities, or vibe..."
                }
                className="w-full resize-none bg-transparent px-1 text-base md:text-lg text-white placeholder:text-neutral-500 focus:outline-none leading-relaxed"
              />
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                <span className="hidden sm:flex items-center gap-1.5 text-[11px] text-neutral-500">
                  <CornerDownLeft className="h-3.5 w-3.5" /> Enter to search · Shift + Enter for a new line
                </span>
                <div className="flex items-center gap-2 ml-auto">
                  {draftQuery && (
                    <button
                      type="button"
                      onClick={() => setDraftQuery("")}
                      className="text-xs text-neutral-400 hover:text-white px-2 py-1"
                    >
                      Clear
                    </button>
                  )}
                  <Button
                    type="button"
                    onClick={() => runAiSearch()}
                    className="h-10 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold gap-2"
                  >
                    <Sparkles className="h-4 w-4" />
                    AI Search
                  </Button>
                </div>
              </div>
            </div>

            {/* Suggested requests strictly from live DB */}
            {Array.isArray(suggestedIntents) && suggestedIntents.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3">
                {suggestedIntents.map((s) => (
                  <button
                    key={s.title}
                    type="button"
                  onClick={() => runAiSearch(s.prompt)}
                  className="text-left rounded-xl border border-white/10 hover:border-amber-400/50 bg-white/[0.03] hover:bg-white/[0.07] px-3 py-2 transition-colors"
                >
                  <span className="block text-xs font-semibold text-amber-300">
                    {s.title}
                  </span>
                  <span className="block text-[11px] text-neutral-400 line-clamp-2 mt-0.5">
                    {s.prompt}
                  </span>
                </button>
              ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 md:px-8 pt-8 grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        {/* Desktop sidebar */}
        <Card className="hidden lg:block rounded-2xl p-5 bg-white lg:sticky lg:top-24 max-h-[calc(100vh-7rem)] overflow-y-auto">
          <div className="flex items-center justify-between border-b pb-3 mb-5">
            <h2 className="font-bold text-base flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-amber-600" />
              Refine Stays
            </h2>
            {hasFilters && (
              <button
                type="button"
                onClick={handleClearAll}
                className="text-xs font-semibold text-amber-700 hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
          {filterPanel}
        </Card>

        <div className="lg:col-span-3 space-y-5">
          {/* AI interpretation + active filter chips */}
          {(aiSummary || hasFilters) && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 px-4 py-3 space-y-2.5">
              {aiSummary && (
                <p className="text-sm text-neutral-800 flex items-start gap-2">
                  <Sparkles className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    {aiSummary.applied.length > 0 ? (
                      <>
                        AI picked up <strong>{aiSummary.applied.length}</strong>{" "}
                        {aiSummary.applied.length === 1 ? "filter" : "filters"} from your request
                        {aiSummary.vibe ? (
                          <> and is ranking hotels for <strong>“{aiSummary.vibe}”</strong>.</>
                        ) : (
                          "."
                        )}
                      </>
                    ) : (
                      <>
                        Ranking hotels by meaning for <strong>“{aiSummary.vibe || aiSummary.original}”</strong>.
                      </>
                    )}{" "}
                    <span className="text-neutral-500">Adjust anything below or in the sidebar.</span>
                  </span>
                </p>
              )}
              {hasFilters && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {chips.map((c) => {
                    const Icon = c.icon;
                    return (
                      <span
                        key={c.key}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white border border-neutral-200 pl-2.5 pr-1 py-1 text-xs font-medium text-neutral-800"
                      >
                        {Icon && <Icon className="h-3 w-3 text-amber-600" />}
                        <span className="max-w-[220px] truncate">{c.label}</span>
                        <button
                          type="button"
                          onClick={c.clear}
                          aria-label={`Remove ${c.label}`}
                          className="rounded-full p-0.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    );
                  })}
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline ml-1"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Result bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-neutral-200 rounded-2xl px-4 py-3">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                className="lg:hidden gap-1.5"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filters{hasFilters ? ` (${chips.length})` : ""}
              </Button>
              <p className="text-sm text-neutral-700">
                <strong>{hotelsList.length}</strong>{" "}
                {hotelsList.length === 1 ? "property" : "properties"}
                {isFetching && !isLoading && (
                  <span className="text-neutral-400"> · updating…</span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-neutral-500 whitespace-nowrap">Sort by:</span>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-48 h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ai_match">Best AI Match</SelectItem>
                  <SelectItem value="price_asc">Price: Low to High</SelectItem>
                  <SelectItem value="price_desc">Price: High to Low</SelectItem>
                  <SelectItem value="rating_desc">Highest Guest Rating</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Mobile filter drawer */}
          {mobileFiltersOpen && (
            <Card className="lg:hidden rounded-2xl p-5 bg-white">
              {filterPanel}
              <Button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full mt-6 bg-neutral-950 hover:bg-neutral-800 text-white"
              >
                Show {hotelsList.length} {hotelsList.length === 1 ? "hotel" : "hotels"}
              </Button>
            </Card>
          )}

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {[...Array(6)].map((_, idx) => (
                <div key={idx} className="space-y-3">
                  <Skeleton className="h-52 w-full rounded-2xl" />
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))}
            </div>
          ) : hotelsList.length === 0 ? (
            <Card className="rounded-2xl p-12 text-center bg-white space-y-3">
              <h3 className="text-lg font-bold">No hotels match all of these filters</h3>
              <p className="text-sm text-neutral-500 max-w-md mx-auto">
                Try widening the price range, lowering the rating tier, or removing a filter chip above.
              </p>
              <Button variant="outline" onClick={handleClearAll}>
                Clear all filters
              </Button>
            </Card>
          ) : (
            <div
              className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 transition-opacity ${
                isFetching ? "opacity-60" : "opacity-100"
              }`}
            >
              {hotelsList.map(({ hotel, confidence }) => (
                <motion.div
                  key={hotel._id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <HotelCard
                    hotel={hotel}
                    confidence={confidence}
                    isSaved={savedIds.has(String(hotel._id))}
                    showConfidence={Boolean(semanticQuery)}
                  />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default ExploreHotelsPage;
