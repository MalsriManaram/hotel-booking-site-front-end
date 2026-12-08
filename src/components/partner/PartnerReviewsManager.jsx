import { useState } from "react";
import { toast } from "sonner";
import { MessageSquareReply, Star, Trash2 } from "lucide-react";
import {
  useGetPartnerReviewsQuery,
  useReplyToReviewMutation,
  useDeleteReviewReplyMutation,
} from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { ReviewListSkeleton } from "@/components/common/skeletons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function PartnerReviewsManager() {
  const { data, isLoading } = useGetPartnerReviewsQuery();
  const [replyToReview, { isLoading: isReplying }] = useReplyToReviewMutation();
  const [deleteReviewReply, { isLoading: isDeletingReply }] =
    useDeleteReviewReplyMutation();
  const [drafts, setDrafts] = useState({});
  const [openId, setOpenId] = useState(null);

  const handleDeleteReply = async (reviewId) => {
    try {
      await deleteReviewReply(reviewId).unwrap();
      toast.success("Management reply deleted");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete reply");
    }
  };

  const reviews = data?.reviews || [];

  const handleReplySubmit = async (reviewId) => {
    const text = (drafts[reviewId] || "").trim();
    if (text.length < 2) {
      toast.error("Please enter a response");
      return;
    }
    try {
      await replyToReview({ id: reviewId, text }).unwrap();
      toast.success("Official hotel response published!");
      setOpenId(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to post reply");
    }
  };

  if (isLoading) {
    return <ReviewListSkeleton count={3} />;
  }

  if (reviews.length === 0) {
    return (
      <Card className="p-8 text-center rounded-2xl border-dashed">
        <p className="text-sm text-muted-foreground">
          No guest reviews on your properties yet.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((rev) => {
        const hasReply = Boolean(rev.hotelReply?.text);
        const isEditing = openId === rev._id;

        return (
          <Card key={rev._id} className="rounded-2xl shadow-sm">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm">
                      {rev.hotelId?.name || "Property"}
                    </span>
                    <Badge variant="outline" className="text-[11px]">
                      {rev.tripType}
                    </Badge>
                    {rev.verifiedStay && (
                      <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 text-[10px]">
                        Verified Stay
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    By {rev.userName} on{" "}
                    {new Date(rev.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center gap-1 bg-amber-50 px-2.5 py-1 rounded-full">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span className="text-xs font-bold text-amber-900">
                    {rev.rating}.0 / 5
                  </span>
                </div>
              </div>

              {rev.title && (
                <h4 className="font-semibold text-sm">{rev.title}</h4>
              )}
              <p className="text-sm text-neutral-700">{rev.comment}</p>

              {hasReply && !isEditing && (
                <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-3.5 text-xs space-y-1">
                  <p className="font-semibold text-neutral-900">
                    Your Management Reply
                    {rev.hotelReply.repliedAt && (
                      <span className="font-normal text-muted-foreground ml-2">
                        ({new Date(rev.hotelReply.repliedAt).toLocaleDateString()})
                      </span>
                    )}
                  </p>
                  <p className="text-neutral-700">{rev.hotelReply.text}</p>
                </div>
              )}

              {isEditing ? (
                <div className="space-y-2 pt-1">
                  <Textarea
                    rows={3}
                    value={drafts[rev._id] ?? rev.hotelReply?.text ?? ""}
                    onChange={(e) =>
                      setDrafts((p) => ({ ...p, [rev._id]: e.target.value }))
                    }
                    placeholder="Thank the guest and respond professionally on behalf of hotel management..."
                  />
                  <div className="flex gap-2 justify-end">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setOpenId(null)}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      disabled={isReplying}
                      onClick={() => handleReplySubmit(rev._id)}
                    >
                      {isReplying ? "Publishing..." : "Publish Reply"}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-end gap-2">
                  {hasReply && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isDeletingReply}
                          className="gap-1.5 text-xs text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete Reply
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Delete Management Reply?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            This will remove your published management reply on{" "}
                            <strong>{rev.userName}&apos;s</strong> review. You
                            can publish a new reply anytime later.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDeleteReply(rev._id)}
                            className="bg-red-600 hover:bg-red-700 text-white"
                          >
                            Delete Reply
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDrafts((p) => ({
                        ...p,
                        [rev._id]: rev.hotelReply?.text || "",
                      }));
                      setOpenId(rev._id);
                    }}
                    className="gap-1.5 text-xs"
                  >
                    <MessageSquareReply className="h-3.5 w-3.5" />
                    {hasReply ? "Edit Reply" : "Reply to Guest"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
