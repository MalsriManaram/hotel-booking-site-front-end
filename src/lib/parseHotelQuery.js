// Lightweight client-side interpreter for natural-language hotel requests.
// Extracts hard constraints (destination, price, rating, amenities) so they can be
// shown as editable filters, and returns the leftover "vibe" text for semantic search.

const AMENITY_PATTERNS = [
  { label: "Free Wi-Fi", re: /\b(?:free\s+)?wi[\s-]?fi\b|\binternet\b/gi },
  { label: "Swimming Pool", re: /\b(?:swimming\s+)?pool\b/gi },
  { label: "Spa & Wellness", re: /\bspa\b|\bwellness\b|\bmassage\b/gi },
  { label: "Restaurant", re: /\brestaurant\b|\bdining\b|\bbreakfast\b/gi },
  { label: "Airport Shuttle", re: /\b(?:airport\s+)?shuttle\b|\bairport\s+transfer\b/gi },
  { label: "Air Conditioning", re: /\bair[\s-]?condition(?:ing|ed)?\b/gi },
  { label: "Coffee maker", re: /\bcoffee(?:\s+maker)?\b/gi },
];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Builds { "paris": "France", "france": "France", ... } from hotel locations
export function buildLocationLookup(hotels = []) {
  const lookup = {};
  for (const h of hotels) {
    if (!h?.location) continue;
    const parts = h.location.split(",").map((p) => p.trim()).filter(Boolean);
    const country = parts[parts.length - 1];
    for (const part of parts) {
      if (part.length >= 3) lookup[part.toLowerCase()] = country;
    }
  }
  return lookup;
}

export function parseHotelQuery(rawText, locationLookup = {}) {
  let text = ` ${String(rawText || "").trim()} `;
  const result = {
    location: null,
    matchedPlace: null,
    maxPrice: null,
    minPrice: null,
    minRating: null,
    amenities: [],
    vibeText: "",
  };
  if (!text.trim()) return result;

  const strip = (re) => {
    text = text.replace(re, " ");
  };

  // Price ceiling: "under $250", "below 300", "max 200", "up to $180"
  const maxRe = /\b(?:under|below|less than|max(?:imum)?|up to|no more than)\s*\$?\s*(\d{2,5})\s*(?:usd|dollars|\/\s*night|per night|a night)?/i;
  const maxMatch = text.match(maxRe);
  if (maxMatch) {
    result.maxPrice = Number(maxMatch[1]);
    strip(maxRe);
  }

  // Price floor: "over $200", "above 250", "at least $150"
  const minRe = /\b(?:over|above|more than|at least|from)\s*\$\s*(\d{2,5})|\b(?:over|above|more than)\s*(\d{2,5})\b/i;
  const minMatch = text.match(minRe);
  if (minMatch) {
    result.minPrice = Number(minMatch[1] || minMatch[2]);
    strip(minRe);
  }

  // Budget words imply a soft ceiling when no explicit price was given
  if (!result.maxPrice && /\b(?:budget|cheap|affordable|inexpensive)\b/i.test(text)) {
    result.maxPrice = 185;
    strip(/\b(?:budget|cheap|affordable|inexpensive)\b/gi);
  }

  // Rating: "4.5+ stars", "rated 4.8", "4.7 rating", "top rated"
  const ratingRe =
    /\b(\d(?:\.\d)?)\s*\+?\s*(?:stars?|★|rating|rated)\b(?:\s*(?:or|and)\s*(?:higher|above|up|better))?|\b(?:rated|rating)\s*(?:of|above|over|at least)?\s*(\d(?:\.\d)?)\s*\+?(?:\s*(?:or|and)\s*(?:higher|above|up|better))?/i;
  const ratingMatch = text.match(ratingRe);
  if (ratingMatch) {
    const val = parseFloat(ratingMatch[1] || ratingMatch[2]);
    if (val >= 1 && val <= 5) result.minRating = val;
    strip(ratingRe);
  } else if (/\b(?:top|best|highest|highly)[\s-]?rated\b/i.test(text)) {
    result.minRating = 4.7;
    strip(/\b(?:top|best|highest|highly)[\s-]?rated\b/gi);
  }

  // Amenities
  for (const item of AMENITY_PATTERNS) {
    item.re.lastIndex = 0;
    if (item.re.test(text)) {
      result.amenities.push(item.label);
      item.re.lastIndex = 0;
      strip(item.re);
    }
  }

  // Destination: longest known place name mentioned
  const places = Object.keys(locationLookup).sort((a, b) => b.length - a.length);
  for (const place of places) {
    const re = new RegExp(`\\b(?:in|at|near|around|to)?\\s*${escapeRegex(place)}\\b`, "i");
    if (re.test(text)) {
      result.location = locationLookup[place];
      result.matchedPlace = place.replace(/\b\w/g, (c) => c.toUpperCase());
      strip(re);
      break;
    }
  }

  // Leftover descriptive words become the semantic "vibe".
  // Trim connector words left dangling after constraints were removed.
  const FILLERS = new Set([
    "with", "and", "in", "for", "a", "an", "the", "or", "under", "over", "near",
    "at", "to", "of", "hotel", "hotels", "stay", "stays", "room", "rooms",
    "higher", "above", "better", "find", "show", "me", "i", "want", "looking", "please",
  ]);
  const words = text.replace(/[,.;!?]+/g, " ").split(/\s+/).filter(Boolean);
  while (words.length && FILLERS.has(words[0].toLowerCase())) words.shift();
  while (words.length && FILLERS.has(words[words.length - 1].toLowerCase())) words.pop();
  result.vibeText = words.join(" ");

  return result;
}
