import { Plus, X } from "lucide-react";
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
            <FormLabel>Cover Image (URL or File Upload)</FormLabel>
            <FormControl>
              <div className="flex gap-2">
                <Input
                  placeholder="https://example.com/hotel-cover.jpg"
                  {...field}
                />
                <label className="inline-flex items-center px-3 py-2 bg-white border rounded-md cursor-pointer hover:bg-neutral-50 shrink-0">
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onFileChange(file);
                    }}
                  />
                  <span className="text-sm font-medium">Upload</span>
                </label>
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="rounded-xl border p-3 flex items-center gap-4 bg-neutral-50/70">
        {previewSrc ? (
          <img
            src={previewSrc}
            alt="Cover preview"
            className="h-36 w-48 object-cover rounded-lg shrink-0"
          />
        ) : (
          <div className="h-36 w-48 rounded-lg bg-muted flex items-center justify-center text-sm text-muted-foreground shrink-0">
            Cover Preview
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Uploaded photos are automatically compressed for fast gallery loading.
        </p>
      </div>

      <div>
        <FormLabel className="block mb-1.5">
          Additional Gallery Image URLs (Optional)
        </FormLabel>
        <div className="flex gap-2">
          <Input
            value={extraImageInput}
            onChange={(e) => setExtraImageInput(e.target.value)}
            placeholder="https://example.com/room-photo.jpg"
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
          <div className="flex flex-wrap gap-2 mt-3">
            {extraImages.map((imgUrl, idx) => (
              <div
                key={idx}
                className="relative w-20 h-16 rounded-lg overflow-hidden border"
              >
                <img
                  src={imgUrl}
                  alt={`Gallery ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    setExtraImages((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="absolute top-1 right-1 bg-black/75 text-white rounded-full p-0.5"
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
