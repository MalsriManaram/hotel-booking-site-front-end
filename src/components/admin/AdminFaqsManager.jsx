import { useState } from "react";
import { toast } from "sonner";
import { Edit3, Plus, Trash2 } from "lucide-react";
import {
  useGetAdminFaqsQuery,
  useCreateFaqMutation,
  useUpdateFaqMutation,
  useDeleteFaqMutation,
} from "@/lib/api";
import { BookingListSkeleton } from "@/components/common/skeletons";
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

const FAQ_CATEGORIES = [
  "Reservations & Bank Transfer",
  "Cancellations & Policies",
  "Pricing & Promos",
  "Account & Loyalty",
  "General",
];

export default function AdminFaqsManager() {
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
          Publish, edit, reorder, or hide questions shown on the Help Center &amp;
          FAQ page.
        </p>
        <Button onClick={openCreate} className="gap-1.5 shrink-0">
          <Plus className="h-4 w-4" /> New FAQ
        </Button>
      </div>

      {isLoading ? (
        <BookingListSkeleton count={4} />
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
                          This question will be permanently removed from the Help
                          Center.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(f)}
                          className="bg-red-600 hover:bg-red-700 text-white"
                        >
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
                    {Array.from(
                      new Set(
                        form.category
                          ? [form.category, ...FAQ_CATEGORIES]
                          : FAQ_CATEGORIES
                      )
                    ).map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Order</label>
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
              <label className="text-xs font-semibold block mb-1">Answer *</label>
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
