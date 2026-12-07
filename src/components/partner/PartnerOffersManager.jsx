import { useState } from "react";
import { toast } from "sonner";
import { Edit3, Plus, Trash2 } from "lucide-react";
import {
  useGetPartnerOffersQuery,
  useCreatePartnerOfferMutation,
  useUpdatePartnerOfferMutation,
  useDeletePartnerOfferMutation,
} from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { CardsGridSkeleton } from "@/components/common/skeletons";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function PartnerOffersManager({ hotels = [] }) {
  const { data, isLoading } = useGetPartnerOffersQuery();
  const [createOffer, { isLoading: isCreating }] =
    useCreatePartnerOfferMutation();
  const [updateOffer, { isLoading: isUpdating }] =
    useUpdatePartnerOfferMutation();
  const [deleteOffer] = useDeletePartnerOfferMutation();

  const offers = data?.offers || [];
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    hotelId: hotels[0]?._id || "",
    code: "",
    title: "",
    subtitle: "",
    discountPercent: 10,
    minNights: 1,
    allowedRoomTypes: [],
    validUntil: "",
    maxUses: 0,
    theme: "gold",
    isActive: true,
  });

  if (!hotels.length) {
    return (
      <Card className="p-8 text-center rounded-2xl border-dashed">
        <p className="text-sm text-muted-foreground">
          Create a property first before launching hotel-exclusive promo codes.
        </p>
      </Card>
    );
  }

  const selectedHotelObj =
    hotels.find((h) => h._id === form.hotelId) || hotels[0];
  const hotelRoomOptions = selectedHotelObj?.roomTypes || [];

  const openCreate = () => {
    setEditing(null);
    setForm({
      hotelId: hotels[0]?._id || "",
      code: "",
      title: "",
      subtitle: "",
      discountPercent: 10,
      minNights: 1,
      allowedRoomTypes: [],
      validUntil: "",
      maxUses: 0,
      theme: "gold",
      isActive: true,
    });
    setDialogOpen(true);
  };

  const openEdit = (offer) => {
    setEditing(offer);
    setForm({
      hotelId: offer.hotelId?._id || offer.hotelId || hotels[0]?._id || "",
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
      theme: offer.theme || "gold",
      isActive: offer.isActive ?? true,
    });
    setDialogOpen(true);
  };

  const toggleRoomKey = (key) => {
    setForm((prev) => ({
      ...prev,
      allowedRoomTypes: prev.allowedRoomTypes.includes(key)
        ? prev.allowedRoomTypes.filter((r) => r !== key)
        : [...prev.allowedRoomTypes, key],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      hotelId: form.hotelId,
      code: form.code.trim().toUpperCase(),
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      discountPercent: Number(form.discountPercent),
      minNights: Number(form.minNights) || 1,
      allowedRoomTypes: form.allowedRoomTypes,
      validUntil: form.validUntil || null,
      maxUses: Number(form.maxUses) || 0,
      theme: form.theme,
      isActive: form.isActive,
    };

    try {
      if (editing) {
        await updateOffer({ id: editing._id, ...payload }).unwrap();
        toast.success(`Updated offer ${payload.code}`);
      } else {
        await createOffer(payload).unwrap();
        toast.success(`Launched hotel offer ${payload.code}`);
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
        `${offer.code} ${!offer.isActive ? "activated" : "paused"}`
      );
    } catch {
      toast.error("Failed to update offer status");
    }
  };

  const handleDelete = async (offer) => {
    if (!window.confirm(`Delete promo code ${offer.code}?`)) return;
    try {
      await deleteOffer(offer._id).unwrap();
      toast.success(`Deleted ${offer.code}`);
    } catch {
      toast.error("Failed to delete offer");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <p className="text-sm text-muted-foreground">
          Create promo codes exclusively for your own hotel(s). Guests see them
          automatically on your property page, inside the Booking Dialog, and on
          the StayLux Offers page.
        </p>
        <Button onClick={openCreate} className="gap-1.5 shrink-0">
          <Plus className="h-4 w-4" /> New Hotel Offer
        </Button>
      </div>

      {isLoading ? (
        <CardsGridSkeleton count={4} columns={2} heightClass="h-44" />
      ) : offers.length === 0 ? (
        <Card className="p-8 text-center rounded-2xl border-dashed">
          <p className="text-muted-foreground">
            You haven&apos;t created any hotel-exclusive offers yet.
          </p>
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
                      <Badge variant="outline" className="text-[11px]">
                        {offer.hotelId?.name || "My Hotel"}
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
                  <div className="text-xs text-neutral-600 flex flex-wrap gap-x-3 gap-y-1">
                    <span>Min nights: {offer.minNights || 1}</span>
                    <span>
                      Rooms:{" "}
                      {offer.allowedRoomTypes?.length
                        ? offer.allowedRoomTypes.join(", ")
                        : "All categories"}
                    </span>
                    <span>
                      Used: {offer.usedCount || 0}
                      {offer.maxUses ? ` / ${offer.maxUses}` : ""}
                    </span>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEdit(offer)}
                    className="gap-1"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(offer)}
                    className="gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </Button>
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
              {editing ? `Edit Offer — ${editing.code}` : "Create Hotel Offer"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold">Property *</label>
              <Select
                value={form.hotelId}
                onValueChange={(v) =>
                  setForm((p) => ({ ...p, hotelId: v, allowedRoomTypes: [] }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose hotel" />
                </SelectTrigger>
                <SelectContent>
                  {hotels.map((h) => (
                    <SelectItem key={h._id} value={h._id}>
                      {h.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold">Promo Code *</label>
                <Input
                  required
                  value={form.code}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      code: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="e.g. OCEAN15"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Discount (%) *</label>
                <Input
                  required
                  type="number"
                  min={1}
                  max={90}
                  value={form.discountPercent}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, discountPercent: e.target.value }))
                  }
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold">Offer Title *</label>
              <Input
                required
                value={form.title}
                onChange={(e) =>
                  setForm((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="e.g. Early Bird Beachfront Escape"
              />
            </div>

            <div>
              <label className="text-xs font-semibold">Subtitle</label>
              <Textarea
                rows={2}
                value={form.subtitle}
                onChange={(e) =>
                  setForm((p) => ({ ...p, subtitle: e.target.value }))
                }
                placeholder="Save 15% on stays of 2+ nights..."
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold">Min Nights</label>
                <Input
                  type="number"
                  min={1}
                  value={form.minNights}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, minNights: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-semibold">
                  Max Uses (0=∞)
                </label>
                <Input
                  type="number"
                  min={0}
                  value={form.maxUses}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, maxUses: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Valid Until</label>
                <Input
                  type="date"
                  value={form.validUntil}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, validUntil: e.target.value }))
                  }
                />
              </div>
            </div>

            {hotelRoomOptions.length > 0 && (
              <div>
                <label className="text-xs font-semibold block mb-1.5">
                  Restrict to Room Categories (leave empty for all rooms)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {hotelRoomOptions.map((rt) => {
                    const rk = rt.roomKey || rt.type;
                    const active = form.allowedRoomTypes.includes(rk);
                    return (
                      <button
                        key={rk}
                        type="button"
                        onClick={() => toggleRoomKey(rk)}
                        className={`text-xs px-2.5 py-1 rounded-full border ${
                          active
                            ? "bg-neutral-950 text-white border-neutral-950"
                            : "bg-white text-neutral-700 border-neutral-200"
                        }`}
                      >
                        {rt.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <Button
              type="submit"
              disabled={isCreating || isUpdating}
              className="w-full"
            >
              {isCreating || isUpdating
                ? "Saving Offer..."
                : editing
                ? "Update Hotel Offer"
                : "Create Hotel Offer"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
