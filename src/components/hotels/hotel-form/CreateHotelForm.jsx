import { useState, useEffect, useMemo } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Building2,
  Check,
  Image as ImageIcon,
  MapPin,
  ShieldCheck,
} from "lucide-react";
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
import RoomCategoriesEditor from "./RoomCategoriesEditor";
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

const WIZARD_STEPS = [
  { id: 0, title: "Basics & Policies", icon: Building2 },
  { id: 1, title: "Photos & Tags", icon: ImageIcon },
  { id: 2, title: "Rooms & Rates", icon: BedDouble },
  { id: 3, title: "Map & Payout", icon: MapPin },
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
  const [step, setStep] = useState(0);

  const [createHotel, { isLoading: isCreatingAdmin }] =
    useCreateHotelMutation();
  const [updateHotel, { isLoading: isUpdatingAdmin }] =
    useUpdateHotelMutation();
  const [createPartnerHotel, { isLoading: isCreatingPartner }] =
    useCreatePartnerHotelMutation();
  const [updatePartnerHotel, { isLoading: isUpdatingPartner }] =
    useUpdatePartnerHotelMutation();
  const isSaving =
    isCreatingAdmin ||
    isUpdatingAdmin ||
    isCreatingPartner ||
    isUpdatingPartner;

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

  const [roomOrganizationMode, setRoomOrganizationMode] = useState(
    initialData?.roomOrganizationMode === "rooms_only"
      ? "rooms_only"
      : "categories"
  );

  const [roomCategories, setRoomCategories] = useState(() => {
    if (initialData?.roomTypes?.length > 0) {
      return initialData.roomTypes.map((r) => ({
        roomKey: r.roomKey || "",
        type: r.type || "custom",
        categoryLabel:
          r.categoryLabel !== undefined
            ? r.categoryLabel
            : r.type && r.type !== "custom" && r.type !== "room"
            ? r.type.charAt(0).toUpperCase() + r.type.slice(1)
            : "",
        name: r.name || "",
        price: String(r.price ?? ""),
        capacityAdults: String(r.capacityAdults ?? 2),
        capacityChildren: String(r.capacityChildren ?? 1),
        totalRooms: String(r.totalRooms ?? 1),
        isActive: r.isActive !== false,
      }));
    }
    return [
      {
        type: "custom",
        categoryLabel: "",
        name: "",
        price: initialData?.price ? String(initialData.price) : "",
        capacityAdults: "2",
        capacityChildren: "1",
        totalRooms: "1",
      },
    ];
  });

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

  const { setValue, watch, reset, trigger } = form;
  const watchedImage = watch("image");
  const watchedLocation = watch("location");
  const watchedName = watch("name");

  useEffect(() => {
    if (!watchedImage) {
      setPreviewSrc("");
      return;
    }
    setPreviewSrc(/^data:|^https?:\/\/|^\//i.test(watchedImage) ? watchedImage : "");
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

  const handleRoomModeChange = (nextMode) => {
    setRoomOrganizationMode(nextMode);
    if (nextMode === "rooms_only") {
      setRoomCategories((prev) =>
        prev.map((item) => ({
          ...item,
          type: "room",
          categoryLabel: "",
        }))
      );
    }
  };

  const updateRoomCategory = (idx, field, value) => {
    setRoomCategories((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        if (field === "categoryLabel") {
          return {
            ...item,
            categoryLabel: value,
            type:
              value
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "") || "custom",
          };
        }
        return { ...item, [field]: value };
      })
    );
  };

  const addRoomCategory = () => {
    const isRoomsOnly = roomOrganizationMode === "rooms_only";
    setRoomCategories((prev) => [
      ...prev,
      {
        type: isRoomsOnly ? "room" : "custom",
        categoryLabel: "",
        name: "",
        price: startingPrice > 0 ? String(startingPrice) : "",
        capacityAdults: "2",
        capacityChildren: "1",
        totalRooms: isRoomsOnly ? "1" : "2",
      },
    ]);
  };

  const removeRoomCategory = (idx) => {
    if (roomCategories.length <= 1) {
      toast.error(
        roomOrganizationMode === "rooms_only"
          ? "A hotel must have at least one room"
          : "A hotel must have at least one room category"
      );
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

  const validateCurrentStep = async (currentStep) => {
    if (currentStep === 0) {
      return await trigger(["name", "location", "description"]);
    }
    if (currentStep === 1) {
      return await trigger(["image"]);
    }
    if (currentStep === 2) {
      const invalidRoom = roomCategories.find(
        (r) => !r.name.trim() || !Number.isFinite(Number(r.price)) || Number(r.price) < 1
      );
      if (roomCategories.length === 0 || invalidRoom) {
        toast.error(
          "Please provide a valid name and price ($1+) for every room category"
        );
        return false;
      }
      const namesLower = roomCategories.map((r) => r.name.trim().toLowerCase());
      if (new Set(namesLower).size !== namesLower.length) {
        toast.error("Give each room category a distinct name");
        return false;
      }
      return true;
    }
    return true;
  };

  const handleNextStep = async () => {
    const ok = await validateCurrentStep(step);
    if (ok) {
      setStep((s) => Math.min(WIZARD_STEPS.length - 1, s + 1));
    }
  };

  const handleJumpStep = async (targetStep) => {
    if (targetStep <= step || isEditMode) {
      setStep(targetStep);
      return;
    }
    const ok = await validateCurrentStep(step);
    if (ok) setStep(targetStep);
  };

  const onSubmit = async (values) => {
    const isRoomsOnly = roomOrganizationMode === "rooms_only";
    const normalizedRooms = roomCategories.map((r) => {
      const cleanCategory = isRoomsOnly ? "" : String(r.categoryLabel || "").trim();
      const derivedType = isRoomsOnly
        ? "room"
        : cleanCategory
        ? cleanCategory
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") || "custom"
        : r.type || "custom";
      return {
        ...(r.roomKey ? { roomKey: r.roomKey } : {}),
        type: derivedType,
        categoryLabel: cleanCategory,
        name: r.name.trim(),
        price: Number(r.price),
        capacityAdults: Math.max(1, Number(r.capacityAdults) || 2),
        capacityChildren: Math.max(0, Number(r.capacityChildren) || 0),
        totalRooms: Math.max(0, Number(r.totalRooms ?? 1)),
        isActive: r.isActive !== false,
      };
    });

    const invalidRoom = normalizedRooms.find(
      (r) => !r.name || !Number.isFinite(r.price) || r.price < 1
    );
    if (normalizedRooms.length === 0 || invalidRoom) {
      setStep(2);
      toast.error(
        isRoomsOnly
          ? "Please provide a valid room name and price ($1+) for every room"
          : "Please provide a valid name and price ($1+) for every room category"
      );
      return;
    }

    const namesLower = normalizedRooms.map((r) => r.name.toLowerCase());
    if (new Set(namesLower).size !== namesLower.length) {
      setStep(2);
      toast.error(
        isRoomsOnly
          ? "Give each room a distinct name (e.g. 'Room 101 – Lotus' & 'Room 102 – Orchid')"
          : "Give each room category a distinct name (e.g. 'Deluxe Ocean View' & 'Deluxe Garden View')"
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
      roomOrganizationMode,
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
          await updatePartnerHotel({
            id: initialData._id,
            ...payload,
          }).unwrap();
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
          toast.success("Hotel created & indexed for AI search", {
            id: toastId,
          });
        }
        reset();
        setPreviewSrc("");
        setExtraImages([]);
        setSelectedAmenities([]);
        setSelectedTags([]);
        setLatInput("");
        setLngInput("");
        setStep(0);
      }
      if (onSuccess) onSuccess();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save hotel", {
        id: toastId,
      });
    }
  };

  const handleFormError = (errors) => {
    if (errors.name || errors.location || errors.description) {
      setStep(0);
    } else if (errors.image) {
      setStep(1);
    } else {
      setStep(3);
    }
    toast.error("Please complete the highlighted required fields.");
  };

  return (
    <div className="space-y-4">
      {isPartnerMode && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 flex items-start gap-2.5 text-xs text-amber-950">
          <ShieldCheck className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Admin Verification Notice:</strong> Submitting a new hotel
            or editing property details sends your listing for StayLux Admin
            verification before going live. Room availability updates in the{" "}
            <strong>Room Availability</strong> tab apply immediately without
            waiting.
          </p>
        </div>
      )}

      {/* Filament-Style 4-Step Wizard Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 rounded-xl bg-neutral-100/90 border border-neutral-200/80">
        {WIZARD_STEPS.map((s) => {
          const Icon = s.icon;
          const isActive = step === s.id;
          const isCompleted = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => handleJumpStep(s.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-left transition-all ${
                isActive
                  ? "bg-neutral-950 text-white shadow-xs"
                  : isCompleted
                  ? "bg-white text-emerald-800 border border-emerald-200 hover:bg-emerald-50/50"
                  : "text-neutral-600 hover:bg-white/70 hover:text-neutral-950"
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                  isActive
                    ? "bg-amber-400 text-neutral-950"
                    : isCompleted
                    ? "bg-emerald-600 text-white"
                    : "bg-neutral-200 text-neutral-700"
                }`}
              >
                {isCompleted ? <Check className="h-3 w-3" /> : s.id + 1}
              </span>
              <span className="min-w-0 flex items-center gap-1 text-xs font-semibold truncate">
                <Icon className="h-3.5 w-3.5 shrink-0 hidden md:inline opacity-75" />
                <span className="truncate">{s.title}</span>
              </span>
            </button>
          );
        })}
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit, handleFormError)}
          className="space-y-5"
        >
          {/* STEP 1: Basics & Policies */}
          <div className={step === 0 ? "space-y-4" : "hidden"}>
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hotel Name *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Cinnamon Grand Luxe"
                        className="bg-white"
                        {...field}
                      />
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
                    <FormLabel>Location (City, Country) *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Colombo, Sri Lanka"
                        className="bg-white"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Property Description *</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={4}
                      placeholder="Describe the atmosphere, views, nearby attractions, and signature experiences..."
                      className="bg-white"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5">
              <FormField
                control={form.control}
                name="checkIn"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Check-In Time</FormLabel>
                    <FormControl>
                      <Input placeholder="14:00" className="bg-white h-9" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="checkOut"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Check-Out Time</FormLabel>
                    <FormControl>
                      <Input placeholder="11:00" className="bg-white h-9" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="freeCancellationHours"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">
                      Property Notice Window (hrs)
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        className="bg-white h-9"
                        {...field}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <div className="rounded-xl border border-neutral-200 bg-white p-4 space-y-2.5">
              <FormLabel className="block text-xs font-semibold text-neutral-900">
                Amenities
              </FormLabel>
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
                      className={`text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${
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
              <div className="flex gap-2 pt-1">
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
          </div>

          {/* STEP 2: Photos & Highlight Tags */}
          <div className={step === 1 ? "space-y-4" : "hidden"}>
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

            <div className="rounded-xl border border-neutral-200 bg-white p-4 space-y-2.5">
              <FormLabel className="block text-xs font-semibold text-neutral-900">
                Property Highlight Tags (displayed on cards &amp; banner)
              </FormLabel>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(
                  new Set([...SUGGESTED_TAGS, ...selectedTags])
                ).map((tag) => {
                  const selected = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${
                        selected
                          ? "bg-amber-500 text-neutral-950 border-amber-500 font-semibold"
                          : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
                      }`}
                    >
                      {selected ? `✓ ${tag}` : tag}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2 pt-1">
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

          {/* STEP 3: Room Categories / Named Rooms & Rates */}
          <div className={step === 2 ? "space-y-4" : "hidden"}>
            <RoomCategoriesEditor
              roomOrganizationMode={roomOrganizationMode}
              onModeChange={handleRoomModeChange}
              roomCategories={roomCategories}
              startingPrice={startingPrice}
              onAdd={addRoomCategory}
              onUpdate={updateRoomCategory}
              onRemove={removeRoomCategory}
            />
          </div>

          {/* STEP 4: Map Location, Internal Contact & Payout Bank */}
          <div className={step === 3 ? "space-y-4" : "hidden"}>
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

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3.5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Internal Admin Contact &amp; Payout Bank Account
                </p>
                <p className="text-[11px] text-emerald-900/80 mt-0.5">
                  Strictly private — never displayed to guests. Used by StayLux
                  Admin for booking alerts, cancellation notices, and 24-hour
                  net payouts.
                </p>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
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
                          className="bg-white h-9 text-xs"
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
                      <FormLabel className="text-xs">Internal Phone</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="+94112345678"
                          className="bg-white h-9 text-xs"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="whatsappNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">
                        Internal WhatsApp
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="+94771234567"
                          className="bg-white h-9 text-xs"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-emerald-200/70">
                <FormField
                  control={form.control}
                  name="payoutBankName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">
                        Payout Bank Name
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. Commercial Bank"
                          className="bg-white h-9 text-xs"
                          {...field}
                        />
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
                        <Input
                          placeholder="e.g. Galle Fort"
                          className="bg-white h-9 text-xs"
                          {...field}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="payoutSwiftCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">
                        SWIFT / BIC Code
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. CCEYLKLX"
                          className="bg-white h-9 text-xs"
                          {...field}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="payoutAccountName"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel className="text-xs">
                        Account Holder Name
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Registered hotel business account name"
                          className="bg-white h-9 text-xs"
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
                        <Input
                          placeholder="e.g. 1000-2345-6789"
                          className="bg-white h-9 text-xs font-mono"
                          {...field}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </div>

          {/* Wizard Footer Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-neutral-200">
            <div className="flex items-center gap-2">
              {step > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className="gap-1.5 rounded-lg"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Previous
                </Button>
              )}
              <span className="text-xs text-neutral-500 tabular-nums">
                Step {step + 1} of {WIZARD_STEPS.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isEditMode && step < WIZARD_STEPS.length - 1 && (
                <Button
                  type="submit"
                  variant="outline"
                  disabled={isSaving}
                  className="rounded-lg text-xs"
                >
                  {isSaving ? "Saving..." : "Save Now"}
                </Button>
              )}

              {step < WIZARD_STEPS.length - 1 ? (
                <Button
                  type="button"
                  onClick={handleNextStep}
                  className="gap-1.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-lg px-5"
                >
                  Next Step
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 bg-neutral-950 hover:bg-neutral-800 text-white rounded-lg"
                >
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
              )}
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default CreateHotelForm;
