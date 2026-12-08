import { useState } from "react";
import { toast } from "sonner";
import { Edit3, Plus, Trash2 } from "lucide-react";
import {
  useGetAdminOffersQuery,
  useCreateOfferMutation,
  useUpdateOfferMutation,
  useDeleteOfferMutation,
} from "@/lib/api";
import {
  FilamentBadge,
  FilamentTable,
} from "@/components/portal/FilamentTable";
import { Button } from "@/components/ui/button";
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
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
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
        title="Offers & Promo Codes"
        description="Promo codes created here immediately work inside the Booking Dialog, Offers page, and AI Concierge."
        tabs={[
          { id: "ALL", label: "All", count: offers.length },
          { id: "active", label: "Active", count: activeCount, tone: "success" },
          { id: "paused", label: "Paused", count: pausedCount },
        ]}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search code, title, or hotel..."
        headerActions={
          <Button
            size="sm"
            onClick={openCreate}
            className="h-9 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white gap-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5 text-amber-400" /> New Offer
          </Button>
        }
        columns={[
          { key: "code", label: "Promo Code & Offer" },
          { key: "scope", label: "Scope" },
          { key: "rules", label: "Discount & Rules" },
          { key: "usage", label: "Usage & Expiry" },
          { key: "active", label: "Active" },
          { key: "actions", label: "Actions", align: "right" },
        ]}
        rows={filteredOffers}
        isLoading={isLoading}
        emptyTitle="No offers found"
        emptyDescription="Create a promotional code to boost bookings across StayLux."
        renderRow={(offer) => (
          <>
            <td className="px-4 py-3.5 min-w-[210px]">
              <span className="font-mono font-bold text-[11px] bg-neutral-950 text-amber-300 px-2 py-0.5 rounded">
                {offer.code}
              </span>
              <p className="font-semibold text-neutral-950 mt-1">
                {offer.title}
              </p>
              {offer.subtitle && (
                <p className="text-[11px] text-neutral-500 truncate max-w-[230px]">
                  {offer.subtitle}
                </p>
              )}
            </td>
            <td className="px-4 py-3.5 whitespace-nowrap">
              <FilamentBadge tone={offer.scope === "hotel" ? "info" : "warning"}>
                {offer.scope === "hotel"
                  ? `Hotel: ${offer.hotelId?.name || "Partner"}`
                  : "Platform-Wide"}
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
            <td className="px-4 py-3.5 whitespace-nowrap tabular-nums">
              <p className="font-medium text-neutral-900">
                {offer.usedCount || 0} / {offer.maxUses > 0 ? offer.maxUses : "∞"}{" "}
                uses
              </p>
              <p className="text-[11px] text-neutral-500">
                {offer.validUntil
                  ? `Exp ${new Date(offer.validUntil).toLocaleDateString()}`
                  : "No expiry"}
              </p>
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
            </td>
          </>
        )}
      />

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
