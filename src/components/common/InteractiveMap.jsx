import { useEffect, useState } from "react";
import { ExternalLink, MapPin } from "lucide-react";

const geocodeCache = new Map();

export function hasValidCoordinates(coords) {
  if (!coords) return false;
  const lat = Number(coords.lat);
  const lng = Number(coords.lng);
  return (
    coords.lat !== "" &&
    coords.lng !== "" &&
    coords.lat !== null &&
    coords.lng !== null &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

// Extracts { lat, lng } from Google Maps URLs (@lat,lng, q=lat,lng, !3dlat!4dlng) or "lat, lng" strings
export function extractCoordsFromMapInput(raw = "") {
  const text = String(raw).trim();
  if (!text) return null;

  const patterns = [
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|ll|query)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/,
  ];

  for (const re of patterns) {
    const m = text.match(re);
    if (m) {
      const lat = parseFloat(m[1]);
      const lng = parseFloat(m[2]);
      if (hasValidCoordinates({ lat, lng })) {
        return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
      }
    }
  }
  return null;
}

export async function geocodeLocation(queryText) {
  const q = String(queryText || "").trim();
  if (!q) return null;

  const direct = extractCoordsFromMapInput(q);
  if (direct) return direct;

  const cacheKey = q.toLowerCase();
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
        q
      )}`,
      {
        signal: controller.signal,
        headers: {
          Accept: "application/json",
        },
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && data[0]) {
      const coords = {
        lat: Number(parseFloat(data[0].lat).toFixed(6)),
        lng: Number(parseFloat(data[0].lon).toFixed(6)),
        displayName: data[0].display_name || q,
      };
      geocodeCache.set(cacheKey, coords);
      return coords;
    }
  } catch {
    // Network, timeout, or rate-limit failure falls back gracefully
  } finally {
    clearTimeout(timeoutId);
  }
  return null;
}

const InteractiveMap = ({
  coordinates = null,
  location = "",
  title = "Location Map",
  className = "h-72",
}) => {
  const explicitValid = hasValidCoordinates(coordinates);
  const [resolved, setResolved] = useState(
    explicitValid
      ? { lat: Number(coordinates.lat), lng: Number(coordinates.lng) }
      : null
  );
  const [isGeocoding, setIsGeocoding] = useState(false);

  useEffect(() => {
    if (explicitValid) {
      setResolved({
        lat: Number(coordinates.lat),
        lng: Number(coordinates.lng),
      });
      return;
    }

    let cancelled = false;
    const targetQuery = location || title;
    if (!targetQuery) {
      setResolved(null);
      return;
    }

    setIsGeocoding(true);
    geocodeLocation(targetQuery).then((found) => {
      if (!cancelled) {
        setResolved(found);
        setIsGeocoding(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [explicitValid, coordinates?.lat, coordinates?.lng, location, title]);

  const externalMapsUrl = resolved
    ? `https://www.google.com/maps/search/?api=1&query=${resolved.lat},${resolved.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${title} ${location}`.trim()
      )}`;

  let osmUrl = "";
  if (resolved) {
    const deltaLat = 0.018;
    const deltaLon = 0.028;
    const bbox = `${(resolved.lng - deltaLon).toFixed(5)}%2C${(
      resolved.lat - deltaLat
    ).toFixed(5)}%2C${(resolved.lng + deltaLon).toFixed(5)}%2C${(
      resolved.lat + deltaLat
    ).toFixed(5)}`;
    osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${resolved.lat.toFixed(
      5
    )}%2C${resolved.lng.toFixed(5)}`;
  }

  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-100 shadow-sm ${className}`}
    >
      {osmUrl ? (
        <iframe
          title={title}
          src={osmUrl}
          className="w-full h-full border-0"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 text-neutral-500 space-y-2">
          <MapPin className="h-7 w-7 text-amber-500" />
          <p className="text-sm font-medium text-neutral-700">
            {isGeocoding
              ? "Locating property on map..."
              : location || "Enter map coordinates or click Locate on Map"}
          </p>
        </div>
      )}

      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        <span className="pointer-events-auto inline-flex items-center gap-1.5 bg-neutral-950/85 backdrop-blur-sm text-white text-xs font-medium px-3 py-1.5 rounded-full shadow">
          <MapPin className="h-3.5 w-3.5 text-amber-400 shrink-0" />
          <span className="truncate max-w-[200px]">
            {location ||
              (resolved
                ? `${resolved.lat.toFixed(4)}, ${resolved.lng.toFixed(4)}`
                : title)}
          </span>
        </span>
        <a
          href={externalMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="pointer-events-auto inline-flex items-center gap-1 bg-white/95 hover:bg-white text-neutral-900 text-xs font-semibold px-3 py-1.5 rounded-full shadow border border-neutral-200 transition-colors"
        >
          <span>Open Map</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
};

export default InteractiveMap;
