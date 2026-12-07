import React, { useState, useEffect, useMemo } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { BedDouble, LocateFixed, MapPin, Plus, Trash2, X } from "lucide-react";
import {
  useCreateHotelMutation,
  useUpdateHotelMutation,
  useCreatePartnerHotelMutation,
  useUpdatePartnerHotelMutation,
} from "@/lib/api";
import InteractiveMap, {
  extractCoordsFromMapInput,
  geocodeLocation,
  hasValidCoordinates,
} from "@/components/InteractiveMap";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const AVAILABLE_AMENITIES = [
  "Free Wi-Fi",
  "Restaurant",
  "Swimming Pool",
  "Spa & Wellness",
  "Fitness Center",
  "Airport Shuttle",
  "Free Parking",
  "Air Conditioning",
  "Rooftop Bar",
  "Beach Access",
  "Flat-screen TV",
  "Coffee maker",
];

const ROOM_TYPE_OPTIONS = [
  { value: "single", label: "Single", defaultName: "Classic Single Room" },
  { value: "double", label: "Double", defaultName: "Superior Double Room" },
  { value: "twin", label: "Twin", defaultName: "Twin Standard Room" },
  { value: "deluxe", label: "Deluxe", defaultName: "Deluxe Panoramic Room" },
  { value: "suite", label: "Suite", defaultName: "Executive Luxury Suite" },
  { value: "family", label: "Family", defaultName: "Family Connecting Room" },
  { value: "villa", label: "Villa", defaultName: "Private Pool Villa" },
  { value: "custom", label: "Custom", defaultName: "Signature Room" },
];

const formSchema = z.object({
  name: z.string().min(1, { message: "Hotel name is required" }),
  location: z.string().min(1, { message: "Location is required" }),
  image: z.string().min(1, { message: "Cover image is required" }),
  description: z.string().min(5, { message: "Description is required" }),
  whatsappNumber: z.string().optional().default(""),
  contactEmail: z
    .string()
    .email("Valid email required")
    .or(z.literal(""))
    .optional()
    .default(""),
  contactPhone: z.string().optional().default(""),
  checkIn: z.string().default("14:00"),
  checkOut: z.string().default("11:00"),
  freeCancellationHours: z.coerce.number().min(0).default(48),
});

function compressImageFile(file, maxWidth = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image"));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const CreateHotelForm = ({ initialData = null, mode = "admin", onSuccess }) => {
  const isEditMode = Boolean(initialData?._id);
  const isPartnerMode = mode === "partner";
  const [createHotel, { isLoading: isCreatingAdmin }] = useCreateHotelMutation();
  const [updateHotel, { isLoading: isUpdatingAdmin }] = useUpdateHotelMutation();
  const [createPartnerHotel, { isLoading: isCreatingPartner }] =
    useCreatePartnerHotelMutation();
  const [updatePartnerHotel, { isLoading: isUpdatingPartner }] =
    useUpdatePartnerHotelMutation();
  const isSaving =
    isCreatingAdmin || isUpdatingAdmin || isCreatingPartner || isUpdatingPartner;

  const [previewSrc, setPreviewSrc] = useState(initialData?.image || "");
  const [selectedAmenities, setSelectedAmenities] = useState(
    initialData?.amenities?.length
      ? initialData.amenities
      : [
          "Free Wi-Fi",
          "Restaurant",
          "Flat-screen TV",
          "Coffee maker",
          "Air Conditioning",
        ]
  );
  const [extraImages, setExtraImages] = useState(
    (initialData?.images || []).filter((u) => u && u !== initialData?.image)
  );
  const [extraImageInput, setExtraImageInput] = useState("");

  // Dynamic Room Categories connected to the hotel's starting price
  const [roomCategories, setRoomCategories] = useState(() => {
    if (initialData?.roomTypes?.length > 0) {
      return initialData.roomTypes.map((r) => ({
        roomKey: r.roomKey || "",
        type: r.type || "single",
        name: r.name || "Classic Room",
        price: String(r.price ?? ""),
        capacityAdults: String(r.capacityAdults ?? 2),
        capacityChildren: String(r.capacityChildren ?? 1),
        totalRooms: String(r.totalRooms ?? 4),
        isActive: r.isActive !== false,
      }));
    }
    const base = initialData?.price ? Number(initialData.price) : 150;
    return [
      {
        type: "single",
        name: "Classic Single Room",
        price: String(base),
        capacityAdults: "2",
        capacityChildren: "1",
        totalRooms: "5",
      },
      {
        type: "double",
        name: "Superior Double Room",
        price: String(Math.round(base * 1.3)),
        capacityAdults: "3",
        capacityChildren: "2",
        totalRooms: "4",
      },
    ];
  });

  // Dynamic Map Location Coordinates
  const [latInput, setLatInput] = useState(
    initialData?.coordinates?.lat != null
      ? String(initialData.coordinates.lat)
      : ""
  );
  const [lngInput, setLngInput] = useState(
    initialData?.coordinates?.lng != null
      ? String(initialData.coordinates.lng)
      : ""
  );
  const [mapLinkInput, setMapLinkInput] = useState("");
  const [isLocating, setIsLocating] = useState(false);

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: initialData?.name || "",
      location: initialData?.location || "",
      image: initialData?.image || "",
      description: initialData?.description || "",
      whatsappNumber: initialData?.whatsappNumber || "",
      contactEmail: initialData?.contactEmail || "",
      contactPhone: initialData?.contactPhone || "",
      checkIn: initialData?.policies?.checkIn || "14:00",
      checkOut: initialData?.policies?.checkOut || "11:00",
      freeCancellationHours: initialData?.policies?.freeCancellationHours ?? 48,
    },
    mode: "onTouched",
  });

  const { setValue, watch, reset } = form;
  const watchedImage = watch("image");
  const watchedLocation = watch("location");
  const watchedName = watch("name");

  useEffect(() => {
    if (!watchedImage) {
      setPreviewSrc("");
      return;
    }
    if (/^data:|^https?:\/\//i.test(watchedImage)) {
      setPreviewSrc(watchedImage);
    } else {
      setPreviewSrc("");
    }
  }, [watchedImage]);

  const startingPrice = useMemo(() => {
    const validPrices = roomCategories
      .map((r) => Number(r.price))
      .filter((p) => Number.isFinite(p) && p > 0);
    return validPrices.length > 0 ? Math.min(...validPrices) : 0;
  }, [roomCategories]);

  const liveCoordinates = useMemo(() => {
    const candidate = { lat: latInput, lng: lngInput };
    return hasValidCoordinates(candidate)
      ? { lat: Number(latInput), lng: Number(lngInput) }
      : null;
  }, [latInput, lngInput]);

  const handleFileChange = async (file) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setValue("image", dataUrl, { shouldValidate: true, shouldDirty: true });
      setPreviewSrc(dataUrl);
    } catch {
      toast.error("Failed to process image file");
    }
  };

  const toggleAmenity = (amenity) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity)
        ? prev.filter((a) => a !== amenity)
        : [...prev, amenity]
    );
  };

  const addExtraImage = () => {
    const trimmed = extraImageInput.trim();
    if (!trimmed) return;
    if (!extraImages.includes(trimmed)) {
      setExtraImages((prev) => [...prev, trimmed]);
    }
    setExtraImageInput("");
  };

  // Room category helpers
  const updateRoomCategory = (idx, field, value) => {
    setRoomCategories((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        if (field === "type") {
          const preset = ROOM_TYPE_OPTIONS.find((opt) => opt.value === value);
          const isDefaultTitle = ROOM_TYPE_OPTIONS.some(
            (opt) => opt.defaultName === item.name
          );
          return {
            ...item,
            type: value,
            name:
              !item.name || isDefaultTitle
                ? preset?.defaultName || item.name
                : item.name,
          };
        }
        return { ...item, [field]: value };
      })
    );
  };

  const addRoomCategory = () => {
    const usedTypes = new Set(roomCategories.map((r) => r.type));
    const nextOpt =
      ROOM_TYPE_OPTIONS.find((o) => !usedTypes.has(o.value)) ||
      ROOM_TYPE_OPTIONS[0];
    const suggestedPrice =
      startingPrice > 0 ? Math.round(startingPrice * 1.5) : 220;

    setRoomCategories((prev) => [
      ...prev,
      {
        type: nextOpt.value,
        name: nextOpt.defaultName,
        price: String(suggestedPrice),
        capacityAdults: nextOpt.value === "suite" ? "4" : "2",
        capacityChildren: "2",
        totalRooms: "3",
      },
    ]);
  };

  const removeRoomCategory = (idx) => {
    if (roomCategories.length <= 1) {
      toast.error("A hotel must have at least one room category");
      return;
    }
    setRoomCategories((prev) => prev.filter((_, i) => i !== idx));
  };

  // Map picker helpers
  const handleLocateFromAddress = async () => {
    const query = [watchedName, watchedLocation].filter(Boolean).join(", ");
    if (!query.trim()) {
      toast.error("Enter a Hotel Name or Location first");
      return;
    }
    setIsLocating(true);
    try {
      const found =
        (await geocodeLocation(query)) ||
        (watchedLocation ? await geocodeLocation(watchedLocation) : null);
      if (found) {
        setLatInput(String(found.lat));
        setLngInput(String(found.lng));
        toast.success(`Pinned map at ${found.lat}, ${found.lng}`);
      } else {
        toast.error(
          "Could not locate that address automatically. Paste a Google Maps link or enter Latitude & Longitude."
        );
      }
    } finally {
      setIsLocating(false);
    }
  };

  const handleApplyMapLink = () => {
    const coords = extractCoordsFromMapInput(mapLinkInput);
    if (!coords) {
      toast.error(
        "No coordinates found. Paste a Google Maps link (containing @lat,lng) or 'lat, lng'."
      );
      return;
    }
    setLatInput(String(coords.lat));
    setLngInput(String(coords.lng));
    setMapLinkInput("");
    toast.success(`Extracted map coordinates: ${coords.lat}, ${coords.lng}`);
  };

  const onSubmit = async (values) => {
    // Validate room categories (hotels can define multiple categories of any type, e.g., multiple Deluxe rooms)
    const normalizedRooms = roomCategories.map((r) => ({
      ...(r.roomKey ? { roomKey: r.roomKey } : {}),
      type: r.type,
      name: r.name.trim(),
      price: Number(r.price),
      capacityAdults: Math.max(1, Number(r.capacityAdults) || 2),
      capacityChildren: Math.max(0, Number(r.capacityChildren) || 0),
      totalRooms: Math.max(0, Number(r.totalRooms ?? 1)),
      isActive: r.isActive !== false,
    }));

    const invalidRoom = normalizedRooms.find(
      (r) => !r.name || !Number.isFinite(r.price) || r.price < 1
    );
    if (normalizedRooms.length === 0 || invalidRoom) {
      toast.error(
        "Please provide a valid name and price ($1+) for every room category"
      );
      return;
    }

    const namesLower = normalizedRooms.map((r) => r.name.toLowerCase());
    if (new Set(namesLower).size !== namesLower.length) {
      toast.error(
        "Give each room category a distinct name (e.g. 'Deluxe Ocean View' & 'Deluxe Garden View')"
      );
      return;
    }

    // Auto-geocode once on submit if admin didn't manually pin coordinates yet
    let finalCoords = liveCoordinates;
    if (!finalCoords && values.location) {
      finalCoords = await geocodeLocation(values.location);
    }

    const lowestRoomPrice = Math.min(...normalizedRooms.map((r) => r.price));

    const cleanWhatsapp = (values.whatsappNumber || "").replace(/[^0-9+]/g, "");
    if (isPartnerMode && cleanWhatsapp.replace(/[^0-9]/g, "").length < 7) {
      toast.error(
        "Please enter a valid Hotel WhatsApp number (including country code) so guest bookings reach your desk"
      );
      return;
    }

    const payload = {
      name: values.name,
      location: values.location,
      image: values.image,
      images: [values.image, ...extraImages],
      price: lowestRoomPrice,
      roomTypes: normalizedRooms,
      coordinates: finalCoords
        ? { lat: Number(finalCoords.lat), lng: Number(finalCoords.lng) }
        : null,
      description: values.description,
      amenities: selectedAmenities,
      whatsappNumber: cleanWhatsapp,
      contactEmail: values.contactEmail || "",
      contactPhone: values.contactPhone || "",
      policies: {
        checkIn: values.checkIn,
        checkOut: values.checkOut,
        freeCancellationHours: Number(values.freeCancellationHours),
      },
    };

    const toastId = toast.loading(
      isEditMode ? "Updating hotel..." : "Creating hotel..."
    );
    try {
      if (isEditMode) {
        if (isPartnerMode) {
          await updatePartnerHotel({ id: initialData._id, ...payload }).unwrap();
        } else {
          await updateHotel({ id: initialData._id, ...payload }).unwrap();
        }
        toast.success("Hotel updated successfully", { id: toastId });
      } else {
        if (isPartnerMode) {
          await createPartnerHotel(payload).unwrap();
          toast.success(
            "Property submitted! It will go live once approved by StayLux Admin.",
            { id: toastId }
          );
        } else {
          await createHotel(payload).unwrap();
          toast.success("Hotel created & indexed for AI search", { id: toastId });
        }
        reset();
        setPreviewSrc("");
        setExtraImages([]);
        setLatInput("");
        setLngInput("");
      }
      if (onSuccess) onSuccess();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save hotel", {
        id: toastId,
      });
    }
  };

  return (
    <div className="py-2">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Left Column: Basic Details & Policies */}
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hotel Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Cinnamon Grand Luxe" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location (City, Country)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Colombo, Sri Lanka"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={4}
                        placeholder="Describe the atmosphere, views, nearby attractions, and signature experiences..."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Hotel Contact & Direct WhatsApp Desk */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Hotel Direct Reservation Desk
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="whatsappNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">
                          Hotel WhatsApp Number{" "}
                          {isPartnerMode ? "*" : "(with country code)"}
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g. +94771234567"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="contactPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">
                          Front Desk Phone
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="+94112345678" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="contactEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">
                        Reservations Email (receives booking alerts)
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="reservations@hotel.com"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Policies */}
              <div className="grid grid-cols-3 gap-3">
                <FormField
                  control={form.control}
                  name="checkIn"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Check-In</FormLabel>
                      <FormControl>
                        <Input placeholder="14:00" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="checkOut"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Check-Out</FormLabel>
                      <FormControl>
                        <Input placeholder="11:00" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="freeCancellationHours"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Free Cancel (hrs)</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              {/* Amenities */}
              <div>
                <FormLabel className="block mb-2">Amenities</FormLabel>
                <div className="flex flex-wrap gap-1.5">
                  {AVAILABLE_AMENITIES.map((am) => {
                    const selected = selectedAmenities.includes(am);
                    return (
                      <button
                        key={am}
                        type="button"
                        onClick={() => toggleAmenity(am)}
                        className={`text-xs px-2.5 py-1.5 rounded-full border transition-colors ${
                          selected
                            ? "bg-neutral-950 text-white border-neutral-950"
                            : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
                        }`}
                      >
                        {selected ? `✓ ${am}` : am}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Cover Image & Extra Gallery */}
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="image"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cover Image (URL or File Upload)</FormLabel>
                    <FormControl>
                      <div className="flex gap-2">
                        <Input
                          placeholder="https://example.com/hotel-cover.jpg"
                          {...field}
                        />
                        <label className="inline-flex items-center px-3 py-2 bg-white border rounded-md cursor-pointer hover:bg-neutral-50 shrink-0">
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleFileChange(file);
                            }}
                          />
                          <span className="text-sm font-medium">Upload</span>
                        </label>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="rounded-xl border p-3 flex items-center gap-4 bg-neutral-50/70">
                {previewSrc ? (
                  <img
                    src={previewSrc}
                    alt="Cover preview"
                    className="h-36 w-48 object-cover rounded-lg shrink-0"
                  />
                ) : (
                  <div className="h-36 w-48 rounded-lg bg-muted flex items-center justify-center text-sm text-muted-foreground shrink-0">
                    Cover Preview
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  Uploaded photos are automatically compressed for fast gallery
                  loading.
                </p>
              </div>

              <div>
                <FormLabel className="block mb-1.5">
                  Additional Gallery Image URLs (Optional)
                </FormLabel>
                <div className="flex gap-2">
                  <Input
                    value={extraImageInput}
                    onChange={(e) => setExtraImageInput(e.target.value)}
                    placeholder="https://example.com/room-photo.jpg"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addExtraImage}
                    className="gap-1 shrink-0"
                  >
                    <Plus className="h-4 w-4" /> Add
                  </Button>
                </div>

                {extraImages.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {extraImages.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        className="relative w-20 h-16 rounded-lg overflow-hidden border"
                      >
                        <img
                          src={imgUrl}
                          alt={`Gallery ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setExtraImages((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="absolute top-1 right-1 bg-black/75 text-white rounded-full p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Dynamic Room Categories Connected to Hotel Starting Price */}
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4 md:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <BedDouble className="h-4 w-4 text-amber-600" />
                  Room Categories & Nightly Pricing (USD)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Hotel starting price is automatically synced to your lowest
                  room rate:{" "}
                  <strong className="text-neutral-950">
                    {startingPrice > 0 ? `$${startingPrice} / night` : "—"}
                  </strong>
                </p>
              </div>
              {roomCategories.length < 4 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={addRoomCategory}
                  className="gap-1.5 bg-white shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Room Category
                </Button>
              )}
            </div>

            <div className="space-y-3">
              {roomCategories.map((room, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-white p-3 rounded-xl border border-neutral-200"
                >
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-neutral-600 block mb-1">
                      Category
                    </label>
                    <Select
                      value={room.type}
                      onValueChange={(val) =>
                        updateRoomCategory(idx, "type", val)
                      }
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROOM_TYPE_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="text-[11px] font-semibold text-neutral-600 block mb-1">
                      Display Name
                    </label>
                    <Input
                      className="h-9 text-xs"
                      value={room.name}
                      onChange={(e) =>
                        updateRoomCategory(idx, "name", e.target.value)
                      }
                      placeholder="Deluxe Ocean Room"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-neutral-600 block mb-1">
                      Price (USD)
                    </label>
                    <Input
                      type="number"
                      min="1"
                      className="h-9 text-xs"
                      value={room.price}
                      onChange={(e) =>
                        updateRoomCategory(idx, "price", e.target.value)
                      }
                      placeholder="180"
                    />
                  </div>

                  <div className="sm:col-span-1">
                    <label className="text-[11px] font-semibold text-neutral-600 block mb-1">
                      Adults
                    </label>
                    <Input
                      type="number"
                      min="1"
                      max="10"
                      className="h-9 text-xs px-2"
                      value={room.capacityAdults}
                      onChange={(e) =>
                        updateRoomCategory(
                          idx,
                          "capacityAdults",
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div className="sm:col-span-1">
                    <label className="text-[11px] font-semibold text-neutral-600 block mb-1">
                      Kids
                    </label>
                    <Input
                      type="number"
                      min="0"
                      max="10"
                      className="h-9 text-xs px-2"
                      value={room.capacityChildren}
                      onChange={(e) =>
                        updateRoomCategory(
                          idx,
                          "capacityChildren",
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-neutral-600 block mb-1">
                      Rooms Count
                    </label>
                    <Input
                      type="number"
                      min="1"
                      className="h-9 text-xs"
                      value={room.totalRooms}
                      onChange={(e) =>
                        updateRoomCategory(idx, "totalRooms", e.target.value)
                      }
                    />
                  </div>

                  <div className="sm:col-span-1 flex justify-end">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => removeRoomCategory(idx)}
                      className="h-9 w-9 text-neutral-400 hover:text-red-600"
                      title="Remove category"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Dynamic Hotel Map Location Picker */}
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4 md:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-amber-600" />
                  Hotel Map Location
                </h3>
                <p className="text-xs text-muted-foreground">
                  Auto-locate from the hotel address, paste a Google Maps link,
                  or enter exact Latitude & Longitude.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isLocating}
                onClick={handleLocateFromAddress}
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
                      onClick={handleApplyMapLink}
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

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={isSaving} className="px-7">
              {isSaving
                ? "Saving..."
                : isEditMode
                ? "Save Hotel Changes"
                : "Create Hotel"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default CreateHotelForm;
