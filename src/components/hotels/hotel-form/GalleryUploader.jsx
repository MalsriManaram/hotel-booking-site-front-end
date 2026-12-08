import { Plus, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

export default function GalleryUploader({
  control,
  previewSrc,
  onFileChange,
  extraImages,
  setExtraImages,
  extraImageInput,
  setExtraImageInput,
  onAddExtraImage,
}) {
  return (
    <div className="space-y-4">
      <FormField
        control={control}
        name="image"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Cover Image (URL or File Upload) *</FormLabel>
            <FormControl>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  placeholder="https://example.com/hotel-cover.jpg"
                  className="bg-white"
                  {...field}
                />
                <label className="inline-flex items-center justify-center gap-1.5 px-3.5 h-10 bg-white border border-neutral-200 rounded-md cursor-pointer hover:bg-neutral-50 shrink-0 text-xs font-semibold text-neutral-800">
                  <Upload className="h-3.5 w-3.5 text-neutral-600" />
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onFileChange(file);
                    }}
                  />
                  <span>Upload Photo</span>
                </label>
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="rounded-xl border border-neutral-200 p-3.5 flex flex-col sm:flex-row sm:items-center gap-4 bg-neutral-50/70">
        {previewSrc ? (
          <img
            src={previewSrc}
            alt="Cover preview"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/assets/hero/hero.jpg";
            }}
            className="h-36 w-full sm:w-52 object-cover rounded-lg border border-neutral-200 bg-white shrink-0"
          />
        ) : (
          <div className="h-36 w-full sm:w-52 rounded-lg bg-neutral-200/70 flex items-center justify-center text-xs font-medium text-neutral-500 shrink-0">
            Cover Image Preview
          </div>
        )}
        <div className="space-y-1 text-xs text-neutral-600">
          <p className="font-semibold text-neutral-900">
            Primary Listing Cover
          </p>
          <p>
            Uploaded photos are automatically compressed for fast gallery
            loading. Use a crisp landscape photo (16:9 or 4:3) for best visual
            presentation.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white p-4 space-y-3">
        <div>
          <FormLabel className="block text-xs font-semibold text-neutral-900">
            Additional Gallery Image URLs (Optional)
          </FormLabel>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            Showcase suites, dining spaces, pools, and views.
          </p>
        </div>
        <div className="flex gap-2">
          <Input
            value={extraImageInput}
            onChange={(e) => setExtraImageInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onAddExtraImage();
              }
            }}
            placeholder="https://example.com/room-photo.jpg"
            className="bg-white text-xs"
          />
          <Button
            type="button"
            variant="outline"
            onClick={onAddExtraImage}
            className="gap-1 shrink-0"
          >
            <Plus className="h-4 w-4" /> Add
          </Button>
        </div>

        {extraImages.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
            {extraImages.map((imgUrl, idx) => (
              <div
                key={`${imgUrl}-${idx}`}
                className="relative aspect-[4/3] rounded-lg overflow-hidden border border-neutral-200 bg-neutral-100"
              >
                <img
                  src={imgUrl}
                  alt={`Gallery ${idx + 1}`}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/assets/hero/hero.jpg";
                  }}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    setExtraImages((prev) => prev.filter((_, i) => i !== idx))
                  }
                  aria-label="Remove gallery image"
                  className="absolute top-1 right-1 bg-black/75 hover:bg-red-600 text-white rounded-full p-1 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
