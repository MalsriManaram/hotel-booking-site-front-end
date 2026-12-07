export const DEFAULT_LOCATIONS = ["ALL", "Australia", "Japan", "Italy", "France"];

export const DEFAULT_AMENITIES = [
  "Free Wi-Fi",
  "Restaurant",
  "Swimming Pool",
  "Spa & Wellness",
  "Airport Shuttle",
];

export const DEFAULT_QUICK_PROMPTS = [
  "Romantic hotel in Paris under $250",
  "Harbour view luxury stay in Sydney",
  "Peaceful garden retreat in Kyoto",
  "Top rated city suite in Tokyo",
];

export const DEFAULT_SUGGESTED_INTENTS = [
  {
    title: "Anniversary weekend",
    prompt: "Romantic stay in Paris under $250 rated 4.5+",
  },
  {
    title: "Harbour views",
    prompt: "Waterfront hotel in Sydney with restaurant",
  },
  {
    title: "Quiet & cultural",
    prompt: "Peaceful garden retreat in Kyoto with spa",
  },
  {
    title: "Value city break",
    prompt: "Affordable central hotel in Tokyo with free wifi",
  },
];

function extractCountry(location) {
  const parts = String(location || "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  return parts[parts.length - 1] || "";
}

/**
 * Resolves Home/Explore filter metadata with 3-tier resilience:
 * 1. Live DB `/api/hotels/filters` response when available
 * 2. Live derivation from the loaded `hotels` array if `/api/hotels/filters` is unavailable
 * 3. Built-in defaults matching the curated global collection so filter pills and
 *    "Try:" quick prompts never disappear.
 */
export function resolveHotelFilters(filtersData, hotels = []) {
  const hotelArray = Array.isArray(hotels) ? hotels : [];

  // 1. Locations
  let locations =
    Array.isArray(filtersData?.locations) && filtersData.locations.length > 1
      ? filtersData.locations
      : null;

  if (!locations && hotelArray.length > 0) {
    const set = new Set();
    for (const h of hotelArray) {
      const c = extractCountry(h?.location);
      if (c) set.add(c);
    }
    if (set.size > 0) {
      locations = ["ALL", ...Array.from(set)];
    }
  }
  if (!locations) {
    locations = DEFAULT_LOCATIONS;
  }

  // 2. Amenities + Counts
  let amenityCounts =
    Array.isArray(filtersData?.amenityCounts) &&
    filtersData.amenityCounts.length > 0
      ? filtersData.amenityCounts
      : null;

  if (!amenityCounts && hotelArray.length > 0) {
    const counter = new Map();
    for (const h of hotelArray) {
      for (const am of h?.amenities || []) {
        const clean = String(am || "").trim();
        if (!clean) continue;
        counter.set(clean, (counter.get(clean) || 0) + 1);
      }
    }
    if (counter.size > 0) {
      amenityCounts = Array.from(counter.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    }
  }
  if (!amenityCounts) {
    amenityCounts = DEFAULT_AMENITIES.map((name) => ({ name, count: 0 }));
  }

  const amenities =
    Array.isArray(filtersData?.amenities) && filtersData.amenities.length > 0
      ? filtersData.amenities
      : amenityCounts.map((a) => a.name);

  // 3. Quick Prompts ("Try: ...")
  const quickPrompts =
    Array.isArray(filtersData?.quickPrompts) &&
    filtersData.quickPrompts.length > 0
      ? filtersData.quickPrompts
      : DEFAULT_QUICK_PROMPTS;

  // 4. Suggested Intents (Explore Hotels cards)
  const suggestedIntents =
    Array.isArray(filtersData?.suggestedIntents) &&
    filtersData.suggestedIntents.length > 0
      ? filtersData.suggestedIntents
      : DEFAULT_SUGGESTED_INTENTS;

  return {
    locations,
    amenities,
    amenityCounts,
    quickPrompts,
    suggestedIntents,
  };
}
