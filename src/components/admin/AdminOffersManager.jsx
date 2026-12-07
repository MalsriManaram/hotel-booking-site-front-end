import { useState } from "react";
import { toast } from "sonner";
import { Edit3, Plus, Trash2 } from "lucide-react";
import {
  useGetAdminOffersQuery,
  useCreateOfferMutation,
  useUpdateOfferMutation,
  useDeleteOfferMutation,
} from "@/lib/api";
import { CardsGridSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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

const ROOM_TYPES = ["single", "double", "twin", "deluxe", "suite", "family", "villa"];

export default function AdminOffersManager() {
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
        ? prev.allowedRoomTypes.filter((x) => x !== rt)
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
        toast.success(`Updated promo code ${payload.code}`);
      } else {
        await createOffer(payload).unwrap();
        toast.success(`Created promo code ${payload.code}`);
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save offer");
    }
  };

  const handleToggleActive = async (offer) => {
    try {
      await updateOffer({ id: offer._id, isActive: !offer.isActive }).unwrap();
      toast.success(`${offer.code} ${offer.isActive ? "paused" : "activated"}`);
    } catch {
      toast.error("Failed to toggle offer status");
    }
  };

  const handleDelete = async (offer) => {
    try {
      await deleteOffer(offer._id).unwrap();
      toast.success(`Deleted promo code ${offer.code}`);
    } catch {
      toast.error("Failed to delete offer");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          Promo codes created here immediately work inside the Booking Dialog,
          Offers page, and AI Concierge.
        </p>
        <Button onClick={openCreate} className="gap-1.5 shrink-0">
          <Plus className="h-4 w-4" /> New Offer
        </Button>
      </div>

      {isLoading ? (
        <CardsGridSkeleton count={4} columns={2} heightClass="h-44" />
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
                      <Badge
                        variant="outline"
                        className={
                          offer.scope === "hotel"
                            ? "bg-blue-50 text-blue-800 border-blue-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }
                      >
                        {offer.scope === "hotel"
                          ? `Hotel: ${offer.hotelId?.name || "Partner"}`
                          : "Platform-Wide"}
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
                        <AlertDialogAction
                          onClick={() => handleDelete(offer)}
                          className="bg-red-600 hover:bg-red-700 text-white"
                        >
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
                  onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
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
