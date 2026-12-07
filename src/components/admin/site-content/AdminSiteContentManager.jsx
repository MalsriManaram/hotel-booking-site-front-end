import { useEffect, useState } from "react";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import {
  useGetSiteContentQuery,
  useUpdateSiteContentMutation,
  useResetSiteContentMutation,
} from "@/lib/api";
import {
  mergeAboutContent,
  mergeContactContent,
} from "@/lib/defaultSiteContent";
import { compressImageFile } from "@/lib/imageUtils";
import { FormCardSkeleton } from "@/components/common/skeletons";
import { Button } from "@/components/ui/button";
import AboutUsContentForm from "./AboutUsContentForm";
import ContactUsContentForm from "./ContactUsContentForm";

export default function AdminSiteContentManager() {
  const { data, isLoading, isError, refetch } = useGetSiteContentQuery();
  const [updateSiteContent, { isLoading: isSaving }] =
    useUpdateSiteContentMutation();
  const [resetSiteContent, { isLoading: isResetting }] =
    useResetSiteContentMutation();

  const [section, setSection] = useState("about");
  const [about, setAbout] = useState(() => mergeAboutContent());
  const [contact, setContact] = useState(() => mergeContactContent());

  useEffect(() => {
    if (!data) return;
    const mergedAbout = mergeAboutContent(data.about);
    const mergedContact = mergeContactContent(data.contact);
    setAbout({
      ...mergedAbout,
      values: mergedAbout.values.map((v) => ({ ...v })),
      highlights: mergedAbout.highlights.map((h) => ({ ...h })),
    });
    setContact({
      ...mergedContact,
      socials: { ...mergedContact.socials },
    });
  }, [data]);

  if (isLoading) {
    return <FormCardSkeleton fields={6} />;
  }

  const handleImageUpload = async (field, file) => {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setAbout((prev) => ({ ...prev, [field]: compressed }));
      toast.success("Image loaded — click Save Changes to publish");
    } catch {
      toast.error("Could not process image file");
    }
  };

  const handleSaveAbout = async (e) => {
    e.preventDefault();
    try {
      await updateSiteContent({ about }).unwrap();
      toast.success("About Us page updated live!");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update About Us page");
    }
  };

  const handleSaveContact = async (e) => {
    e.preventDefault();
    try {
      await updateSiteContent({ contact }).unwrap();
      toast.success("Contact Us page & Footer updated live!");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update Contact Us page");
    }
  };

  const handleReset = async () => {
    if (
      !window.confirm(
        "Reset both About Us and Contact Us pages back to default StayLux content?"
      )
    ) {
      return;
    }
    try {
      await resetSiteContent().unwrap();
      toast.success("Reset About Us & Contact Us to default content");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to reset page content");
    }
  };

  return (
    <div className="space-y-5">
      {isError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
          <span>
            Could not load saved content from the server — showing default
            StayLux content. Click Save to publish or retry loading.
          </span>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Retry Load
          </Button>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={section === "about" ? "default" : "outline"}
            onClick={() => setSection("about")}
          >
            About Us Page
          </Button>
          <Button
            size="sm"
            variant={section === "contact" ? "default" : "outline"}
            onClick={() => setSection("contact")}
          >
            Contact Us &amp; Footer
          </Button>
        </div>

        <Button
          size="sm"
          variant="outline"
          disabled={isResetting}
          onClick={handleReset}
          className="gap-1.5 text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Defaults
        </Button>
      </div>

      {section === "about" ? (
        <AboutUsContentForm
          about={about}
          setAbout={setAbout}
          onImageUpload={handleImageUpload}
          onSubmit={handleSaveAbout}
          isSaving={isSaving}
        />
      ) : (
        <ContactUsContentForm
          contact={contact}
          setContact={setContact}
          onSubmit={handleSaveContact}
          isSaving={isSaving}
        />
      )}
    </div>
  );
}
