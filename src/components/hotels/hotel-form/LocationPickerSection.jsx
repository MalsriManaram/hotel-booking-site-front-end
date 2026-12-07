import { LocateFixed, MapPin } from "lucide-react";
import InteractiveMap from "@/components/common/InteractiveMap";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LocationPickerSection({
  latInput,
  setLatInput,
  lngInput,
  setLngInput,
  mapLinkInput,
  setMapLinkInput,
  liveCoordinates,
  watchedLocation,
  watchedName,
  isLocating,
  onLocateFromAddress,
  onApplyMapLink,
}) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4 md:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-base flex items-center gap-2">
            <MapPin className="h-4 w-4 text-amber-600" />
            Hotel Map Location
          </h3>
          <p className="text-xs text-muted-foreground">
            Auto-locate from the hotel address, paste a Google Maps link, or
            enter exact Latitude &amp; Longitude.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isLocating}
          onClick={onLocateFromAddress}
          className="gap-1.5 bg-white shrink-0"
        >
          <LocateFixed className="h-3.5 w-3.5 text-amber-600" />
          {isLocating ? "Locating..." : "Locate from Address"}
        </Button>
      </div>

      <div className="grid md:grid-cols-2 gap-4 items-start">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1">
                Latitude
              </label>
              <Input
                type="number"
                step="any"
                value={latInput}
                onChange={(e) => setLatInput(e.target.value)}
                placeholder="e.g. 6.9271"
                className="bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">
                Longitude
              </label>
              <Input
                type="number"
                step="any"
                value={lngInput}
                onChange={(e) => setLngInput(e.target.value)}
                placeholder="e.g. 79.8612"
                className="bg-white"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1">
              Paste Google Maps Link or &ldquo;lat, lng&rdquo;
            </label>
            <div className="flex gap-2">
              <Input
                value={mapLinkInput}
                onChange={(e) => setMapLinkInput(e.target.value)}
                placeholder="https://maps.google.com/@6.9271,79.8612,15z"
                className="bg-white text-xs"
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={onApplyMapLink}
              >
                Extract
              </Button>
            </div>
          </div>
        </div>

        <InteractiveMap
          coordinates={liveCoordinates}
          location={watchedLocation}
          title={watchedName || "Property Map Preview"}
          className="h-44"
        />
      </div>
    </div>
  );
}
