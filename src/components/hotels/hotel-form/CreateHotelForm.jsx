import { useState, useEffect, useMemo } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import {
  useCreateHotelMutation,
  useUpdateHotelMutation,
  useCreatePartnerHotelMutation,
  useUpdatePartnerHotelMutation,
} from "@/lib/api";
import { compressImageFile } from "@/lib/imageUtils";
import {
  extractCoordsFromMapInput,
  geocodeLocation,
  hasValidCoordinates,
} from "@/components/common/InteractiveMap";
import GalleryUploader from "./GalleryUploader";
import RoomCategoriesEditor, { ROOM_TYPE_OPTIONS } from "./RoomCategoriesEditor";
import LocationPickerSection from "./LocationPickerSection";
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

const SUGGESTED_TAGS = [
  "Romantic Escape",
  "Waterfront View",
  "City Center",
  "Wellness & Retreat",
  "Ultra Luxury",
  "Great Value",
  "Family Friendly",
  "Heritage Boutique",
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
  payoutBankName: z.string().optional().default(""),
  payoutBranchName: z.string().optional().default(""),
  payoutAccountName: z.string().optional().default(""),
  payoutAccountNumber: z.string().optional().default(""),
  payoutSwiftCode: z.string().optional().default(""),
  checkIn: z.string().default("14:00"),
  checkOut: z.string().default("11:00"),
  freeCancellationHours: z.coerce.number().min(0).default(48),
});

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
    initialData?.amenities?.length ? initialData.amenities : []
  );
  const [customAmenityInput, setCustomAmenityInput] = useState("");
  const [selectedTags, setSelectedTags] = useState(
    Array.isArray(initialData?.tags) ? initialData.tags : []
  );
  const [customTagInput, setCustomTagInput] = useState("");
  const [extraImages, setExtraImages] = useState(
    (initialData?.images || []).filter((u) => u && u !== initialData?.image)
  );
  const [extraImageInput, setExtraImageInput] = useState("");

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

  const [latInput, setLatInput] = useState(
    initialData?.coordinates?.lat != null ? String(initialData.coordinates.lat) : ""
  );
  const [lngInput, setLngInput] = useState(
    initialData?.coordinates?.lng != null ? String(initialData.coordinates.lng) : ""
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
      payoutBankName: initialData?.payoutBankDetails?.bankName || "",
      payoutBranchName: initialData?.payoutBankDetails?.branchName || "",
      payoutAccountName: initialData?.payoutBankDetails?.accountName || "",
      payoutAccountNumber: initialData?.payoutBankDetails?.accountNumber || "",
      payoutSwiftCode: initialData?.payoutBankDetails?.swiftCode || "",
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
    setPreviewSrc(/^data:|^https?:\/\//i.test(watchedImage) ? watchedImage : "");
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

  const addCustomAmenity = () => {
    const clean = customAmenityInput.trim();
    if (!clean) return;
    if (!selectedAmenities.includes(clean)) {
      setSelectedAmenities((prev) => [...prev, clean]);
    }
    setCustomAmenityInput("");
  };

  const toggleTag = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const addCustomTag = () => {
    const clean = customTagInput.trim();
    if (!clean) return;
    if (!selectedTags.includes(clean)) {
      setSelectedTags((prev) => [...prev, clean]);
    }
    setCustomTagInput("");
  };

  const addExtraImage = () => {
    const trimmed = extraImageInput.trim();
    if (!trimmed) return;
    if (!extraImages.includes(trimmed)) {
      setExtraImages((prev) => [...prev, trimmed]);
    }
    setExtraImageInput("");
  };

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
      ROOM_TYPE_OPTIONS[3];
    const suggestedPrice =
      startingPrice > 0 ? Math.round(startingPrice * 1.5) : 220;

    setRoomCategories((prev) => [
      ...prev,
      {
        type: nextOpt.value,
        name: `${nextOpt.defaultName}${
          prev.some((p) => p.name === nextOpt.defaultName)
            ? ` ${prev.length + 1}`
            : ""
        }`,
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

    const cleanWhatsapp = (values.whatsappNumber || "").replace(/[^0-9+]/g, "");

    let finalCoords = liveCoordinates;
    if (!finalCoords && values.location) {
      finalCoords = await geocodeLocation(values.location);
    }

    const payload = {
      name: values.name,
      location: values.location,
      image: values.image,
      images: [values.image, ...extraImages],
      price: Math.min(...normalizedRooms.map((r) => r.price)),
      roomTypes: normalizedRooms,
      coordinates: finalCoords
        ? { lat: Number(finalCoords.lat), lng: Number(finalCoords.lng) }
        : null,
      description: values.description,
      amenities: selectedAmenities,
      tags: selectedTags,
      whatsappNumber: cleanWhatsapp,
      contactEmail: values.contactEmail || "",
      contactPhone: values.contactPhone || "",
      payoutBankDetails: {
        bankName: values.payoutBankName || "",
        branchName: values.payoutBranchName || "",
        accountName: values.payoutAccountName || "",
        accountNumber: values.payoutAccountNumber || "",
        swiftCode: values.payoutSwiftCode || "",
      },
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
          toast.success(
            "Hotel details updated & submitted for StayLux Admin verification!",
            { id: toastId }
          );
        } else {
          await updateHotel({ id: initialData._id, ...payload }).unwrap();
          toast.success("Hotel updated successfully", { id: toastId });
        }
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
        setSelectedAmenities([]);
        setSelectedTags([]);
        setLatInput("");
        setLngInput("");
      }
      if (onSuccess) onSuccess();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save hotel", { id: toastId });
    }
  };

  return (
    <div className="py-2">
      {isPartnerMode && (
        <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
          <ShieldCheck className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Admin Verification Notice:</strong> Submitting a new hotel
            or editing property details sends your listing for StayLux Admin
            verification before going live. Need to change room counts or
            block dates? Use the{" "}
            <strong>Room Availability (Instant)</strong> tab — room availability
            updates apply immediately without waiting for approval.
          </p>
        </div>
      )}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Left Column: Basic Details, Direct Contact, Policies & Amenities */}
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
                      <Input placeholder="e.g. Colombo, Sri Lanka" {...field} />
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

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                    Internal Admin Contact &amp; Payout Bank Account
                  </p>
                  <p className="text-[11px] text-emerald-900/80">
                    Strictly private — never displayed to guests. Used only by
                    StayLux Admin to send booking alerts, cancellation notices,
                    and wire your net payouts.
                  </p>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="contactEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">
                          Internal Notifications Email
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
                  <FormField
                    control={form.control}
                    name="contactPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">
                          Internal Admin Phone / WhatsApp
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="+94112345678" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3 pt-1 border-t border-emerald-200/70">
                  <FormField
                    control={form.control}
                    name="payoutBankName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">
                          Payout Bank Name
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Commercial Bank" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="payoutBranchName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Branch</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Galle Fort" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="payoutAccountName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">
                          Account Holder Name
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Registered hotel account name"
                            {...field}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="payoutAccountNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">
                          Bank Account Number
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. 1000-2345-6789" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              </div>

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

              <div>
                <FormLabel className="block mb-2">Amenities</FormLabel>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(
                    new Set([...AVAILABLE_AMENITIES, ...selectedAmenities])
                  ).map((am) => {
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
                <div className="flex gap-2 mt-2">
                  <Input
                    value={customAmenityInput}
                    onChange={(e) => setCustomAmenityInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomAmenity();
                      }
                    }}
                    placeholder="Add custom amenity (e.g. Butler Service)..."
                    className="h-8 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addCustomAmenity}
                    className="h-8 text-xs shrink-0"
                  >
                    Add
                  </Button>
                </div>
              </div>

              <div>
                <FormLabel className="block mb-2">
                  Property Highlight Tags (displayed on cards &amp; banner)
                </FormLabel>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(new Set([...SUGGESTED_TAGS, ...selectedTags])).map(
                    (tag) => {
                      const selected = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className={`text-xs px-2.5 py-1.5 rounded-full border transition-colors ${
                            selected
                              ? "bg-amber-500 text-neutral-950 border-amber-500 font-semibold"
                              : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
                          }`}
                        >
                          {selected ? `✓ ${tag}` : tag}
                        </button>
                      );
                    }
                  )}
                </div>
                <div className="flex gap-2 mt-2">
                  <Input
                    value={customTagInput}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomTag();
                      }
                    }}
                    placeholder="Add custom tag (e.g. Tea Country Escape)..."
                    className="h-8 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addCustomTag}
                    className="h-8 text-xs shrink-0"
                  >
                    Add
                  </Button>
                </div>
              </div>
            </div>

            {/* Right Column: Cover Image & Gallery */}
            <GalleryUploader
              control={form.control}
              previewSrc={previewSrc}
              onFileChange={handleFileChange}
              extraImages={extraImages}
              setExtraImages={setExtraImages}
              extraImageInput={extraImageInput}
              setExtraImageInput={setExtraImageInput}
              onAddExtraImage={addExtraImage}
            />
          </div>

          <RoomCategoriesEditor
            roomCategories={roomCategories}
            startingPrice={startingPrice}
            onAdd={addRoomCategory}
            onUpdate={updateRoomCategory}
            onRemove={removeRoomCategory}
          />

          <LocationPickerSection
            latInput={latInput}
            setLatInput={setLatInput}
            lngInput={lngInput}
            setLngInput={setLngInput}
            mapLinkInput={mapLinkInput}
            setMapLinkInput={setMapLinkInput}
            liveCoordinates={liveCoordinates}
            watchedLocation={watchedLocation}
            watchedName={watchedName}
            isLocating={isLocating}
            onLocateFromAddress={handleLocateFromAddress}
            onApplyMapLink={handleApplyMapLink}
          />

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={isSaving} className="px-7">
              {isSaving
                ? "Saving..."
                : isPartnerMode
                ? isEditMode
                  ? "Save & Submit for Verification"
                  : "Submit Property for Verification"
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
