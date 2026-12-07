import { useState } from "react";
import { toast } from "sonner";
import { Edit3, Plus, Trash2 } from "lucide-react";
import {
  useGetAdminDestinationsQuery,
  useCreateDestinationMutation,
  useUpdateDestinationMutation,
  useDeleteDestinationMutation,
} from "@/lib/api";
import { compressImageFile } from "@/lib/imageUtils";
import { CardsGridSkeleton } from "@/components/common/skeletons";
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

export default function AdminDestinationsManager() {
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
      const dataUrl = await compressImageFile(file, 1100, 0.8);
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          Manage city dossiers displayed on the Destinations page and curated
          itineraries used by the Concierge.
        </p>
        <Button onClick={openCreate} className="gap-1.5 shrink-0">
          <Plus className="h-4 w-4" /> New Destination
        </Button>
      </div>

      {isLoading ? (
        <CardsGridSkeleton count={4} columns={2} />
      ) : destinations.length === 0 ? (
        <Card className="p-8 text-center rounded-2xl border-dashed">
          <p className="text-muted-foreground">No destination guides yet.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {destinations.map((d) => (
            <Card key={d._id} className="rounded-2xl overflow-hidden bg-white">
              <CardContent className="p-4 flex flex-col sm:flex-row gap-4 sm:items-center">
                <img
                  src={d.image || "/assets/hero/hero.jpg"}
                  alt={d.city}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/assets/hero/hero.jpg";
                  }}
                  className="w-full sm:w-24 h-36 sm:h-24 rounded-xl object-cover shrink-0 bg-neutral-100"
                />
                <div className="flex-1 min-w-0 space-y-1 w-full">
                  <div className="flex items-center gap-2 flex-wrap">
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

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0">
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
                          <AlertDialogTitle>Delete {d.city}?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This removes the destination guide from the public
                            Destinations page.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(d)}
                            className="bg-red-600 hover:bg-red-700 text-white"
                          >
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
                <label className="text-xs font-semibold block mb-1">City *</label>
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
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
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
                onChange={(e) => setForm({ ...form, bestSeason: e.target.value })}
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
                placeholder={
                  "Sunset walk along Galle Face\nOld Dutch Hospital gourmet dinner\nBoutique tea tasting tour"
                }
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
