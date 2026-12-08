import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, RotateCcw, Save, Trash2 } from "lucide-react";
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
import ActionPromptDialog from "@/components/portal/ActionPromptDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import AboutUsContentForm from "./AboutUsContentForm";
import ContactUsContentForm from "./ContactUsContentForm";

export default function AdminSiteContentManager() {
  const { data, isLoading, isError, refetch } = useGetSiteContentQuery();
  const [updateSiteContent, { isLoading: isSaving }] =
    useUpdateSiteContentMutation();
  const [resetSiteContent, { isLoading: isResetting }] =
    useResetSiteContentMutation();

  const [section, setSection] = useState("about");
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [about, setAbout] = useState(null);
  const [contact, setContact] = useState(null);
  const [exchangeRates, setExchangeRates] = useState([]);

  useEffect(() => {
    if (!data) return;
    const mergedAbout = mergeAboutContent(data.about) || {
      eyebrow: "",
      headline: "",
      subtitle: "",
      heroImage: "",
      heroBannerTitle: "",
      missionTitle: "",
      missionText: "",
      valuesHeading: "",
      values: [],
      teamHeading: "",
      teamImage: "",
      teamDescription: "",
      globalReachHeading: "",
      highlights: [],
    };
    const mergedContact = mergeContactContent(data.contact) || {
      eyebrow: "",
      headline: "",
      subtitle: "",
      supportTitle: "",
      supportSubtitle: "",
      email: "",
      phone: "",
      whatsappNumber: "",
      address: "",
      mapLocation: "",
      mapTitle: "",
      responseTimeNote: "",
      calloutTitle: "",
      calloutDescription: "",
      socials: { facebook: "", twitter: "", instagram: "", linkedin: "" },
    };
    setAbout({
      ...mergedAbout,
      values: (mergedAbout.values || []).map((v) => ({ ...v })),
      highlights: (mergedAbout.highlights || []).map((h) => ({ ...h })),
    });
    setContact({
      ...mergedContact,
      socials: { ...(mergedContact.socials || {}) },
    });
    if (Array.isArray(data.exchangeRates)) {
      setExchangeRates(data.exchangeRates.map((r) => ({ ...r })));
    }
  }, [data]);

  if (isLoading || (!isError && (!about || !contact))) {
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

  const handleSaveCurrencies = async (e) => {
    e.preventDefault();
    const cleaned = exchangeRates
      .map((r) => ({
        code: String(r.code || "").trim().toUpperCase(),
        symbol: String(r.symbol || "").trim() || "$",
        rate: Number(r.rate),
        label: String(r.label || "").trim() || String(r.code || "").trim().toUpperCase(),
      }))
      .filter((r) => r.code.length >= 2 && Number.isFinite(r.rate) && r.rate > 0);

    if (cleaned.length === 0) {
      toast.error("Please add at least one valid currency.");
      return;
    }

    try {
      await updateSiteContent({ exchangeRates: cleaned }).unwrap();
      toast.success("Currencies & exchange rates updated live!");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update exchange rates");
    }
  };

  const handleConfirmReset = async () => {
    try {
      await resetSiteContent().unwrap();
      toast.success("Reset About Us & Contact Us to default content");
      setResetConfirmOpen(false);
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
          <Button
            size="sm"
            variant={section === "currencies" ? "default" : "outline"}
            onClick={() => setSection("currencies")}
          >
            Currencies &amp; Rates ({exchangeRates.length})
          </Button>
        </div>

        <Button
          size="sm"
          variant="outline"
          disabled={isResetting}
          onClick={() => setResetConfirmOpen(true)}
          className="gap-1.5 text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Defaults
        </Button>
      </div>

      {section === "about" ? (
        about ? (
          <AboutUsContentForm
            about={about}
            setAbout={setAbout}
            onImageUpload={handleImageUpload}
            onSubmit={handleSaveAbout}
            isSaving={isSaving}
          />
        ) : null
      ) : section === "contact" ? (
        contact ? (
          <ContactUsContentForm
            contact={contact}
            setContact={setContact}
            onSubmit={handleSaveContact}
            isSaving={isSaving}
          />
        ) : null
      ) : (
        <form onSubmit={handleSaveCurrencies} className="space-y-4">
          <Card className="rounded-2xl">
            <CardContent className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-base">
                    Display Currencies &amp; Exchange Rates (Base: 1 USD)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    All hotel prices are stored in USD and converted live across
                    the site using these rates.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="gap-1.5"
                  onClick={() =>
                    setExchangeRates((prev) => [
                      ...prev,
                      { code: "", symbol: "", rate: 1, label: "" },
                    ])
                  }
                >
                  <Plus className="h-4 w-4" /> Add Currency
                </Button>
              </div>

              <div className="space-y-2.5">
                {exchangeRates.map((curr, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end border rounded-xl p-3 bg-neutral-50/70"
                  >
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-semibold">Code *</label>
                      <Input
                        required
                        maxLength={8}
                        value={curr.code}
                        disabled={curr.code === "USD" && idx === 0}
                        onChange={(e) =>
                          setExchangeRates((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, code: e.target.value.toUpperCase() }
                                : item
                            )
                          )
                        }
                        placeholder="LKR"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-semibold">Symbol *</label>
                      <Input
                        required
                        maxLength={12}
                        value={curr.symbol}
                        onChange={(e) =>
                          setExchangeRates((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, symbol: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Rs. "
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="text-[11px] font-semibold">
                        Rate per 1 USD *
                      </label>
                      <Input
                        required
                        type="number"
                        step="any"
                        min="0.0001"
                        value={curr.rate}
                        onChange={(e) =>
                          setExchangeRates((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, rate: e.target.value } : item
                            )
                          )
                        }
                        placeholder="300"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="text-[11px] font-semibold">
                        Dropdown Label *
                      </label>
                      <Input
                        required
                        maxLength={40}
                        value={curr.label}
                        onChange={(e) =>
                          setExchangeRates((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, label: e.target.value } : item
                            )
                          )
                        }
                        placeholder="LKR (Rs.)"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={curr.code === "USD"}
                        title={
                          curr.code === "USD"
                            ? "Base currency USD cannot be removed"
                            : "Remove currency"
                        }
                        onClick={() =>
                          setExchangeRates((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" disabled={isSaving} className="gap-1.5">
              <Save className="h-4 w-4" />
              {isSaving ? "Saving..." : "Save Currencies & Rates"}
            </Button>
          </div>
        </form>
      )}

      <ActionPromptDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Reset Site Content to Defaults?"
        description="This resets both the About Us and Contact Us pages back to default StayLux copy. Your custom edits will be overwritten."
        tone="danger"
        inputType="none"
        confirmLabel="Reset to Defaults"
        isSubmitting={isResetting}
        onConfirm={handleConfirmReset}
      />
    </div>
  );
}
