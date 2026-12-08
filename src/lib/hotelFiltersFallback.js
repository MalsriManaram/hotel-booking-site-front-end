/**
 * Resolves Home/Explore filter metadata strictly from live DB responses.
 * Returns null for each field until DB data has loaded — never injects
 * hardcoded dummy countries, amenities, prompts, or intents.
 */

function extractCountry(location) {
  const parts = String(location || "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  return parts[parts.length - 1] || "";
}

export function resolveHotelFilters(filtersData, hotels = null) {
  const hotelArray = Array.isArray(hotels) ? hotels : [];

  // 1. Locations (DB filters -> derived from DB hotels -> null)
  let locations =
    Array.isArray(filtersData?.locations) && filtersData.locations.length > 0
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

  // 2. Amenities + Counts (DB filters -> derived from DB hotels -> null)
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

  const amenities =
    Array.isArray(filtersData?.amenities) && filtersData.amenities.length > 0
      ? filtersData.amenities
      : amenityCounts
      ? amenityCounts.map((a) => a.name)
      : null;

  // 3. Quick Prompts ("Try: ...") — strictly from DB
  const quickPrompts =
    Array.isArray(filtersData?.quickPrompts) &&
    filtersData.quickPrompts.length > 0
      ? filtersData.quickPrompts
      : null;

  // 4. Suggested Intents — strictly from DB
  const suggestedIntents =
    Array.isArray(filtersData?.suggestedIntents) &&
    filtersData.suggestedIntents.length > 0
      ? filtersData.suggestedIntents
      : null;

  return {
    locations,
    amenities,
    amenityCounts,
    quickPrompts,
    suggestedIntents,
  };
}
