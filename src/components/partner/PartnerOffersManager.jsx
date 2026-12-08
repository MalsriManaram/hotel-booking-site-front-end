import { useState } from "react";
import { toast } from "sonner";
import { Edit3, Plus, Trash2 } from "lucide-react";
import {
  useGetPartnerOffersQuery,
  useCreatePartnerOfferMutation,
  useUpdatePartnerOfferMutation,
  useDeletePartnerOfferMutation,
} from "@/lib/api";
import { Card } from "@/components/ui/card";
import {
  FilamentBadge,
  FilamentTable,
} from "@/components/portal/FilamentTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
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
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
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
    try {
      await deleteOffer(offer._id).unwrap();
      toast.success(`Deleted ${offer.code}`);
    } catch {
      toast.error("Failed to delete offer");
    }
  };

  const activeCount = offers.filter((o) => o.isActive).length;
  const pausedCount = offers.length - activeCount;
  const filteredOffers = offers.filter((o) => {
    if (statusFilter === "active" && !o.isActive) return false;
    if (statusFilter === "paused" && o.isActive) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [o.code, o.title, o.subtitle, o.hotelId?.name]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-4">
      <FilamentTable
        title="Hotel Offers & Promo Codes"
        description="Promo codes created exclusively for your own hotel(s) appear automatically on your listing and checkout."
        tabs={[
          { id: "ALL", label: "All", count: offers.length },
          { id: "active", label: "Active", count: activeCount, tone: "success" },
          { id: "paused", label: "Paused", count: pausedCount },
        ]}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search code, title, or property..."
        headerActions={
          <Button
            size="sm"
            onClick={openCreate}
            className="h-9 rounded-lg bg-[#081513] hover:bg-[#102924] text-white gap-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5 text-emerald-400" /> New Hotel Offer
          </Button>
        }
        columns={[
          { key: "code", label: "Promo Code & Offer" },
          { key: "property", label: "Property" },
          { key: "discount", label: "Discount & Rules" },
          { key: "usage", label: "Usage" },
          { key: "active", label: "Active" },
          { key: "actions", label: "Actions", align: "right" },
        ]}
        rows={filteredOffers}
        isLoading={isLoading}
        emptyTitle="No hotel offers yet"
        emptyDescription="Launch a seasonal promo code exclusive to your rooms."
        renderRow={(offer) => (
          <>
            <td className="px-4 py-3.5 min-w-[200px]">
              <span className="font-mono font-bold text-[11px] bg-neutral-950 text-amber-300 px-2 py-0.5 rounded">
                {offer.code}
              </span>
              <p className="font-semibold text-neutral-950 mt-1">
                {offer.title}
              </p>
              {offer.subtitle && (
                <p className="text-[11px] text-neutral-500 truncate max-w-[220px]">
                  {offer.subtitle}
                </p>
              )}
            </td>
            <td className="px-4 py-3.5 whitespace-nowrap">
              <FilamentBadge tone="info">
                {offer.hotelId?.name || "My Property"}
              </FilamentBadge>
            </td>
            <td className="px-4 py-3.5 whitespace-nowrap">
              <FilamentBadge tone="success">
                {offer.discountPercent}% OFF
              </FilamentBadge>
              <p className="text-[11px] text-neutral-500 mt-1">
                Min {offer.minNights || 1}n ·{" "}
                {offer.allowedRoomTypes?.length
                  ? offer.allowedRoomTypes.join(", ")
                  : "All rooms"}
              </p>
            </td>
            <td className="px-4 py-3.5 whitespace-nowrap tabular-nums text-neutral-700">
              {offer.usedCount || 0}
              {offer.maxUses ? ` / ${offer.maxUses}` : " / ∞"}
            </td>
            <td className="px-4 py-3.5 whitespace-nowrap">
              <Switch
                checked={Boolean(offer.isActive)}
                onCheckedChange={() => handleToggleActive(offer)}
              />
            </td>
            <td className="px-4 py-3.5 text-right whitespace-nowrap">
              <div className="inline-flex items-center justify-end gap-1.5">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => openEdit(offer)}
                  className="h-7 w-7 p-0 rounded-md text-neutral-600 hover:text-neutral-950"
                  title="Edit offer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0 rounded-md text-red-600 hover:bg-red-50 hover:text-red-700"
                      title="Delete offer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Delete promo code {offer.code}?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        Guests will no longer be able to apply this code when
                        booking your rooms.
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
            </td>
          </>
        )}
      />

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
