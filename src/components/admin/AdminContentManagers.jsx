import { useState } from "react";
import { toast } from "sonner";
import { Edit3, Plus, Trash2, Eye } from "lucide-react";
import {
  useGetAdminOffersQuery,
  useCreateOfferMutation,
  useUpdateOfferMutation,
  useDeleteOfferMutation,
  useGetAdminDestinationsQuery,
  useCreateDestinationMutation,
  useUpdateDestinationMutation,
  useDeleteDestinationMutation,
  useGetAdminFaqsQuery,
  useCreateFaqMutation,
  useUpdateFaqMutation,
  useDeleteFaqMutation,
  useGetHotelsQuery,
  useDeleteHotelMutation,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import CreateHotelForm from "@/components/CreateHotelForm";
import { Link } from "react-router";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ROOM_TYPES = ["single", "double", "deluxe", "suite"];
const FAQ_CATEGORIES = [
  "Reservations & WhatsApp",
  "Cancellations & Policies",
  "Pricing & Promos",
  "Account & Loyalty",
  "General",
];

function compressImage(file, maxWidth = 1100, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image"));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ===========================
   1. ADMIN HOTELS MANAGER
=========================== */
export function AdminHotelManager() {

  const [creatingHotel, setCreatingHotel] = useState(false);
  const [hotelFilter, setHotelFilter] = useState("");
  const [editingHotel, setEditingHotel] = useState(null);

  const { formatPrice } = useCurrency();
  const [deleteHotel] = useDeleteHotelMutation();
  const { data: hotelsData = [], isLoading: loadingHotels } = useGetHotelsQuery();

  const hotels = Array.isArray(hotelsData) ? hotelsData : hotelsData?.hotels || [];

  const handleDeleteHotel = async (id, name) => {
    try {
      await deleteHotel(id).unwrap();
      toast.success(`Deleted ${name}`);
    } catch {
      toast.error("Failed to delete hotel");
    }
  };

  const hotelList = Array.isArray(hotels) ? hotels : hotels?.hotels || [];
  const filteredHotels = hotelList.filter(
    (h) =>
      h.name?.toLowerCase().includes(hotelFilter.toLowerCase()) ||
      h.location?.toLowerCase().includes(hotelFilter.toLowerCase())
  );

  return (
          <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-muted-foreground">
                  Hotels are the core of the hotel booking system.
                </p>
                <Button onClick={() => setCreatingHotel(true)} className="gap-1.5 shrink-0">
                  <Plus className="h-4 w-4" /> New Hotel
                </Button>
              </div>

              <Input
                value={hotelFilter}
                onChange={(e) => setHotelFilter(e.target.value)}
                placeholder="Search hotels by name or destination..."
                className="max-w-md"
              />

            {loadingHotels ? (
              <p className="text-sm text-muted-foreground">Loading Hotels...</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredHotels.map((hotel) => (
                  <Card key={hotel._id} className="rounded-2xl overflow-hidden">
                    <CardContent className="p-4 flex gap-4 items-center">
                      <img
                        src={hotel.image}
                        alt={hotel.name}
                        className="w-24 h-24 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <h3 className="font-bold text-base truncate">
                          {hotel.name}
                        </h3>
                        <p className="text-xs text-muted-foreground truncate">
                          {hotel.location}
                        </p>
                        <p className="text-sm font-semibold">
                          From {formatPrice(hotel.price)} / night •{" "}
                          {hotel.rating || "New"}★
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {hotel.roomTypes?.length || 0} room{" "}
                          {(hotel.roomTypes?.length || 0) === 1
                            ? "category"
                            : "categories"}
                          {hotel.coordinates?.lat != null &&
                          hotel.coordinates?.lng != null
                            ? " • Map pinned"
                            : " • Auto-located map"}
                        </p>
                      </div>

                      <div className="flex flex-col gap-2">
                        <Button size="sm" variant="ghost" asChild className="gap-1">
                          <Link to={`/hotels/${hotel._id}`}>
                            <Eye className="h-3.5 w-3.5" /> Preview
                          </Link>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingHotel(hotel)}
                          className="gap-1"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </Button>

                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="sm" variant="destructive" className="gap-1">
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Delete {hotel.name}?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This permanently removes the hotel listing and its AI search vector.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() =>
                                  handleDeleteHotel(hotel._id, hotel.name)
                                }
                              >
                                Delete Hotel
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Create Property Modal */}
            <Dialog
              open={creatingHotel}
              onOpenChange={setCreatingHotel}
            >
              <DialogContent className="max-w-4xl w-11/12 max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create Property </DialogTitle>
                </DialogHeader>
                {creatingHotel && (
                  <CreateHotelForm
                    onSuccess={() => setCreatingHotel(false)}
                  />
                )}
              </DialogContent>
            </Dialog>


            {/* Edit Property Modal */}
            <Dialog
              open={Boolean(editingHotel)}
              onOpenChange={(open) => !open && setEditingHotel(null)}
            >
              <DialogContent className="max-w-4xl w-11/12 max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Edit Property — {editingHotel?.name}</DialogTitle>
                </DialogHeader>
                {editingHotel && (
                  <CreateHotelForm
                    initialData={editingHotel}
                    onSuccess={() => setEditingHotel(null)}
                  />
                )}
              </DialogContent>
            </Dialog>
        </div>
  )
}

/* ===========================
   2. ADMIN OFFERS MANAGER
=========================== */
export function AdminOffersManager() {
  const { data, isLoading } = useGetAdminOffersQuery();
  const [createOffer, { isLoading: isCreating }] = useCreateOfferMutation();
  const [updateOffer, { isLoading: isUpdating }] = useUpdateOfferMutation();
  const [deleteOffer] = useDeleteOfferMutation();

  const offers = data?.offers || [];
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    code: "",
    title: "",
    subtitle: "",
    discountPercent: 10,
    minNights: 1,
    allowedRoomTypes: [],
    validUntil: "",
    maxUses: 0,
    theme: "obsidian",
    isActive: true,
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      code: "",
      title: "",
      subtitle: "",
      discountPercent: 10,
      minNights: 1,
      allowedRoomTypes: [],
      validUntil: "",
      maxUses: 0,
      theme: "obsidian",
      isActive: true,
    });
    setDialogOpen(true);
  };

  const openEdit = (offer) => {
    setEditing(offer);
    setForm({
      code: offer.code || "",
      title: offer.title || "",
      subtitle: offer.subtitle || "",
      discountPercent: offer.discountPercent || 10,
      minNights: offer.minNights || 1,
      allowedRoomTypes: offer.allowedRoomTypes || [],
      validUntil: offer.validUntil
        ? new Date(offer.validUntil).toISOString().slice(0, 10)
        : "",
      maxUses: offer.maxUses || 0,
      theme: offer.theme || "obsidian",
      isActive: offer.isActive ?? true,
    });
    setDialogOpen(true);
  };

  const toggleRoomType = (rt) => {
    setForm((prev) => ({
      ...prev,
      allowedRoomTypes: prev.allowedRoomTypes.includes(rt)
        ? prev.allowedRoomTypes.filter((r) => r !== rt)
        : [...prev.allowedRoomTypes, rt],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      code: form.code.trim().toUpperCase(),
      discountPercent: Number(form.discountPercent),
      minNights: Number(form.minNights) || 1,
      maxUses: Number(form.maxUses) || 0,
      validUntil: form.validUntil || null,
    };

    try {
      if (editing) {
        await updateOffer({ id: editing._id, ...payload }).unwrap();
        toast.success(`Updated offer ${payload.code}`);
      } else {
        await createOffer(payload).unwrap();
        toast.success(`Created offer ${payload.code}`);
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save offer");
    }
  };

  const handleToggleActive = async (offer) => {
    try {
      await updateOffer({ id: offer._id, isActive: !offer.isActive }).unwrap();
      toast.success(
        `${offer.code} ${offer.isActive ? "paused" : "activated"}`
      );
    } catch {
      toast.error("Failed to toggle offer status");
    }
  };

  const handleDelete = async (offer) => {
    try {
      await deleteOffer(offer._id).unwrap();
      toast.success(`Deleted ${offer.code}`);
    } catch {
      toast.error("Failed to delete offer");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          Promo codes created here immediately work inside the Booking Dialog,
          Offers page, and AI Concierge.
        </p>
        <Button onClick={openCreate} className="gap-1.5 shrink-0">
          <Plus className="h-4 w-4" /> New Offer
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading offers...</p>
      ) : offers.length === 0 ? (
        <Card className="p-8 text-center rounded-2xl border-dashed">
          <p className="text-muted-foreground">No offers created yet.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {offers.map((offer) => (
            <Card key={offer._id} className="rounded-2xl shadow-xs">
              <CardContent className="p-5 flex flex-col justify-between gap-4 h-full">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-sm bg-neutral-950 text-amber-300 px-2.5 py-1 rounded-md">
                        {offer.code}
                      </span>
                      <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                        {offer.discountPercent}% OFF
                      </Badge>
                      <Badge variant={offer.isActive ? "secondary" : "outline"}>
                        {offer.isActive ? "Active" : "Paused"}
                      </Badge>
                    </div>
                    <Switch
                      checked={Boolean(offer.isActive)}
                      onCheckedChange={() => handleToggleActive(offer)}
                    />
                  </div>

                  <h3 className="font-bold text-base">{offer.title}</h3>
                  {offer.subtitle && (
                    <p className="text-xs text-muted-foreground">
                      {offer.subtitle}
                    </p>
                  )}

                  <div className="text-xs text-neutral-600 flex flex-wrap gap-x-3 gap-y-1 pt-1">
                    <span>Min nights: {offer.minNights || 1}</span>
                    <span>
                      Rooms:{" "}
                      {offer.allowedRoomTypes?.length
                        ? offer.allowedRoomTypes.join(", ")
                        : "All"}
                    </span>
                    <span>
                      Used: {offer.usedCount || 0} /{" "}
                      {offer.maxUses > 0 ? offer.maxUses : "∞"}
                    </span>
                    {offer.validUntil && (
                      <span>
                        Expires:{" "}
                        {new Date(offer.validUntil).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEdit(offer)}
                    className="gap-1"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="destructive" className="gap-1">
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Delete promo code {offer.code}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          Guests will no longer be able to apply this code at
                          checkout.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDelete(offer)}>
                          Delete Offer
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit Offer — ${editing.code}` : "Create Promo Offer"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Promo Code *
                </label>
                <Input
                  value={form.code}
                  onChange={(e) =>
                    setForm({ ...form, code: e.target.value.toUpperCase() })
                  }
                  placeholder="SUMMER25"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Discount % (1–90) *
                </label>
                <Input
                  type="number"
                  min="1"
                  max="90"
                  value={form.discountPercent}
                  onChange={(e) =>
                    setForm({ ...form, discountPercent: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">
                Offer Title *
              </label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Summer Escape Privilege"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">
                Subtitle / Description
              </label>
              <Input
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="Save 25% on coastal and suite stays"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Min Nights
                </label>
                <Input
                  type="number"
                  min="1"
                  value={form.minNights}
                  onChange={(e) =>
                    setForm({ ...form, minNights: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Max Uses (0=∞)
                </label>
                <Input
                  type="number"
                  min="0"
                  value={form.maxUses}
                  onChange={(e) =>
                    setForm({ ...form, maxUses: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Valid Until
                </label>
                <Input
                  type="date"
                  value={form.validUntil}
                  onChange={(e) =>
                    setForm({ ...form, validUntil: e.target.value })
                  }
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1.5">
                Restrict to Room Types (leave empty for all)
              </label>
              <div className="flex flex-wrap gap-2">
                {ROOM_TYPES.map((rt) => {
                  const selected = form.allowedRoomTypes.includes(rt);
                  return (
                    <button
                      key={rt}
                      type="button"
                      onClick={() => toggleRoomType(rt)}
                      className={`text-xs px-3 py-1.5 rounded-full border capitalize ${
                        selected
                          ? "bg-neutral-950 text-amber-300 border-neutral-950"
                          : "bg-white text-neutral-700 border-neutral-200"
                      }`}
                    >
                      {selected ? `✓ ${rt}` : rt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">
                Voucher Card Style
              </label>
              <Select
                value={form.theme}
                onValueChange={(val) => setForm({ ...form, theme: val })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="obsidian">Obsidian Dark</SelectItem>
                  <SelectItem value="gold">Champagne Gold</SelectItem>
                  <SelectItem value="charcoal">Warm Charcoal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating || isUpdating}>
                {isCreating || isUpdating ? "Saving..." : "Save Offer"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ===========================
   3. ADMIN DESTINATIONS MANAGER
=========================== */
export function AdminDestinationsManager() {
  const { data, isLoading } = useGetAdminDestinationsQuery();
  const [createDest, { isLoading: isCreating }] =
    useCreateDestinationMutation();
  const [updateDest, { isLoading: isUpdating }] =
    useUpdateDestinationMutation();
  const [deleteDest] = useDeleteDestinationMutation();

  const destinations = data?.destinations || [];
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    city: "",
    country: "",
    filterKey: "",
    vibe: "",
    bestSeason: "",
    image: "",
    summary: "",
    highlightsText: "",
    order: 0,
    isActive: true,
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      city: "",
      country: "",
      filterKey: "",
      vibe: "",
      bestSeason: "",
      image: "",
      summary: "",
      highlightsText: "",
      order: destinations.length + 1,
      isActive: true,
    });
    setDialogOpen(true);
  };

  const openEdit = (d) => {
    setEditing(d);
    setForm({
      city: d.city || "",
      country: d.country || "",
      filterKey: d.filterKey || "",
      vibe: d.vibe || "",
      bestSeason: d.bestSeason || "",
      image: d.image || "",
      summary: d.summary || "",
      highlightsText: (d.highlights || []).join("\n"),
      order: d.order || 0,
      isActive: d.isActive ?? true,
    });
    setDialogOpen(true);
  };

  const handleImageUpload = async (file) => {
    if (!file) return;
    try {
      const dataUrl = await compressImage(file);
      setForm((prev) => ({ ...prev, image: dataUrl }));
    } catch {
      toast.error("Failed to process image");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const highlights = form.highlightsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      city: form.city.trim(),
      country: form.country.trim(),
      filterKey: (form.filterKey || form.country).trim(),
      vibe: form.vibe.trim() || "Curated Luxury",
      bestSeason: form.bestSeason.trim() || "Year-round",
      image: form.image.trim(),
      summary: form.summary.trim(),
      highlights,
      order: Number(form.order) || 0,
      isActive: form.isActive,
    };

    try {
      if (editing) {
        await updateDest({ id: editing._id, ...payload }).unwrap();
        toast.success(`Updated ${payload.city}`);
      } else {
        await createDest(payload).unwrap();
        toast.success(`Created destination ${payload.city}`);
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save destination");
    }
  };

  const handleToggle = async (d) => {
    try {
      await updateDest({ id: d._id, isActive: !d.isActive }).unwrap();
      toast.success(`${d.city} ${d.isActive ? "hidden" : "published"}`);
    } catch {
      toast.error("Failed to update destination");
    }
  };

  const handleDelete = async (d) => {
    try {
      await deleteDest(d._id).unwrap();
      toast.success(`Deleted ${d.city}`);
    } catch {
      toast.error("Failed to delete destination");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          Manage city dossiers displayed on the Destinations page and curated
          itineraries used by the Concierge.
        </p>
        <Button onClick={openCreate} className="gap-1.5 shrink-0">
          <Plus className="h-4 w-4" /> New Destination
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading destinations...</p>
      ) : destinations.length === 0 ? (
        <Card className="p-8 text-center rounded-2xl border-dashed">
          <p className="text-muted-foreground">No destination guides yet.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {destinations.map((d) => (
            <Card key={d._id} className="rounded-2xl overflow-hidden">
              <CardContent className="p-4 flex gap-4 items-center">
                <img
                  src={d.image}
                  alt={d.city}
                  className="w-24 h-24 rounded-xl object-cover shrink-0 bg-neutral-100"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base truncate">
                      {d.city}, {d.country}
                    </h3>
                    <Badge variant={d.isActive ? "secondary" : "outline"}>
                      {d.isActive ? "Live" : "Hidden"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    Filter key: <strong>{d.filterKey}</strong> • {d.bestSeason}
                  </p>
                  <p className="text-xs text-neutral-600 line-clamp-2">
                    {d.summary}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <Switch
                    checked={Boolean(d.isActive)}
                    onCheckedChange={() => handleToggle(d)}
                  />
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEdit(d)}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="destructive">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Delete {d.city}?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            This removes the destination guide from the public
                            Destinations page.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(d)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit ${editing.city}` : "Add Destination Guide"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-1">
                  City *
                </label>
                <Input
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="Colombo"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Country *
                </label>
                <Input
                  value={form.country}
                  onChange={(e) =>
                    setForm({ ...form, country: e.target.value })
                  }
                  placeholder="Sri Lanka"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Hotel Filter Key *
                </label>
                <Input
                  value={form.filterKey}
                  onChange={(e) =>
                    setForm({ ...form, filterKey: e.target.value })
                  }
                  placeholder="Sri Lanka"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Vibe Badge
                </label>
                <Input
                  value={form.vibe}
                  onChange={(e) => setForm({ ...form, vibe: e.target.value })}
                  placeholder="Coastal Heritage"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Sort Order
                </label>
                <Input
                  type="number"
                  value={form.order}
                  onChange={(e) => setForm({ ...form, order: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">
                Best Season to Visit
              </label>
              <Input
                value={form.bestSeason}
                onChange={(e) =>
                  setForm({ ...form, bestSeason: e.target.value })
                }
                placeholder="December – March"
              />
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">
                Cover Image (URL or Upload) *
              </label>
              <div className="flex gap-2">
                <Input
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="https://... or /assets/hero/hero.jpg"
                  required
                />
                <label className="inline-flex items-center px-3 py-2 bg-white border rounded-md cursor-pointer hover:bg-neutral-50 text-xs font-medium shrink-0">
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      handleImageUpload(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  Upload
                </label>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">
                Summary *
              </label>
              <Textarea
                rows={3}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                placeholder="Editorial overview of this destination..."
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">
                Day-by-Day Highlights (one highlight per line)
              </label>
              <Textarea
                rows={3}
                value={form.highlightsText}
                onChange={(e) =>
                  setForm({ ...form, highlightsText: e.target.value })
                }
                placeholder={"Sunset walk along Galle Face\nOld Dutch Hospital gourmet dinner\nBoutique tea tasting tour"}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating || isUpdating}>
                {isCreating || isUpdating ? "Saving..." : "Save Destination"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ===========================
   4. ADMIN FAQS MANAGER
=========================== */
export function AdminFaqsManager() {
  const { data, isLoading } = useGetAdminFaqsQuery();
  const [createFaq, { isLoading: isCreating }] = useCreateFaqMutation();
  const [updateFaq, { isLoading: isUpdating }] = useUpdateFaqMutation();
  const [deleteFaq] = useDeleteFaqMutation();

  const faqs = data?.faqs || [];
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    category: FAQ_CATEGORIES[0],
    question: "",
    answer: "",
    order: 0,
    isPublished: true,
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      category: FAQ_CATEGORIES[0],
      question: "",
      answer: "",
      order: faqs.length + 1,
      isPublished: true,
    });
    setDialogOpen(true);
  };

  const openEdit = (f) => {
    setEditing(f);
    setForm({
      category: f.category || FAQ_CATEGORIES[0],
      question: f.question || "",
      answer: f.answer || "",
      order: f.order || 0,
      isPublished: f.isPublished ?? true,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      order: Number(form.order) || 0,
    };
    try {
      if (editing) {
        await updateFaq({ id: editing._id, ...payload }).unwrap();
        toast.success("FAQ updated");
      } else {
        await createFaq(payload).unwrap();
        toast.success("FAQ added");
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save FAQ");
    }
  };

  const handleToggle = async (f) => {
    try {
      await updateFaq({ id: f._id, isPublished: !f.isPublished }).unwrap();
      toast.success(f.isPublished ? "FAQ hidden" : "FAQ published");
    } catch {
      toast.error("Failed to update FAQ");
    }
  };

  const handleDelete = async (f) => {
    try {
      await deleteFaq(f._id).unwrap();
      toast.success("FAQ deleted");
    } catch {
      toast.error("Failed to delete FAQ");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          Publish, edit, reorder, or hide questions shown on the Help Center &
          FAQ page.
        </p>
        <Button onClick={openCreate} className="gap-1.5 shrink-0">
          <Plus className="h-4 w-4" /> New FAQ
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading FAQs...</p>
      ) : faqs.length === 0 ? (
        <Card className="p-8 text-center rounded-2xl border-dashed">
          <p className="text-muted-foreground">No FAQ items yet.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {faqs.map((f) => (
            <Card key={f._id} className="rounded-2xl">
              <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-[11px]">
                      #{f.order || 0} • {f.category}
                    </Badge>
                    <Badge variant={f.isPublished ? "secondary" : "outline"}>
                      {f.isPublished ? "Published" : "Hidden"}
                    </Badge>
                  </div>
                  <h3 className="font-bold text-base">{f.question}</h3>
                  <p className="text-xs text-neutral-600 line-clamp-2">
                    {f.answer}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Switch
                    checked={Boolean(f.isPublished)}
                    onCheckedChange={() => handleToggle(f)}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEdit(f)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this FAQ?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This question will be permanently removed from the
                          Help Center.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDelete(f)}>
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit FAQ" : "Add New FAQ"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="text-xs font-semibold block mb-1">
                  Category *
                </label>
                <Select
                  value={form.category}
                  onValueChange={(val) => setForm({ ...form, category: val })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FAQ_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Order
                </label>
                <Input
                  type="number"
                  value={form.order}
                  onChange={(e) => setForm({ ...form, order: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">
                Question *
              </label>
              <Input
                value={form.question}
                onChange={(e) => setForm({ ...form, question: e.target.value })}
                placeholder="How do I modify my check-in date?"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">
                Answer *
              </label>
              <Textarea
                rows={4}
                value={form.answer}
                onChange={(e) => setForm({ ...form, answer: e.target.value })}
                placeholder="Write a clear, helpful answer..."
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating || isUpdating}>
                {isCreating || isUpdating ? "Saving..." : "Save FAQ"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
