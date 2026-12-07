import { Save, Upload } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function AboutUsContentForm({
  about,
  setAbout,
  onImageUpload,
  onSubmit,
  isSaving,
}) {
  const updateCardList = (listKey, idx, field, value) => {
    setAbout((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((item, i) =>
        i === idx ? { ...item, [field]: value } : item
      ),
    }));
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Card className="rounded-2xl">
        <CardContent className="p-6 space-y-4">
          <h3 className="font-bold text-base">Header &amp; Hero Banner</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold">Eyebrow Label</label>
              <Input
                value={about.eyebrow || ""}
                onChange={(e) =>
                  setAbout((p) => ({ ...p, eyebrow: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="text-xs font-semibold">Page Headline *</label>
              <Input
                required
                value={about.headline || ""}
                onChange={(e) =>
                  setAbout((p) => ({ ...p, headline: e.target.value }))
                }
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold">Subtitle</label>
            <Textarea
              rows={2}
              value={about.subtitle || ""}
              onChange={(e) =>
                setAbout((p) => ({ ...p, subtitle: e.target.value }))
              }
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="text-xs font-semibold">
                Hero Banner Overlay Title
              </label>
              <Input
                value={about.heroBannerTitle || ""}
                onChange={(e) =>
                  setAbout((p) => ({ ...p, heroBannerTitle: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="text-xs font-semibold">
                Hero Image URL or Upload
              </label>
              <div className="flex gap-2">
                <Input
                  value={about.heroImage || ""}
                  onChange={(e) =>
                    setAbout((p) => ({ ...p, heroImage: e.target.value }))
                  }
                  placeholder="/assets/hero/hero.jpg or https://..."
                />
                <label className="inline-flex items-center justify-center px-3 rounded-md border bg-neutral-50 hover:bg-neutral-100 cursor-pointer shrink-0">
                  <Upload className="h-4 w-4" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      onImageUpload("heroImage", e.target.files?.[0])
                    }
                  />
                </label>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl">
        <CardContent className="p-6 space-y-4">
          <h3 className="font-bold text-base">Mission &amp; Team Section</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold">Mission Heading</label>
              <Input
                value={about.missionTitle || ""}
                onChange={(e) =>
                  setAbout((p) => ({ ...p, missionTitle: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="text-xs font-semibold">Team Heading</label>
              <Input
                value={about.teamHeading || ""}
                onChange={(e) =>
                  setAbout((p) => ({ ...p, teamHeading: e.target.value }))
                }
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold">Mission Statement</label>
            <Textarea
              rows={3}
              value={about.missionText || ""}
              onChange={(e) =>
                setAbout((p) => ({ ...p, missionText: e.target.value }))
              }
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold">
                Team Photo URL or Upload
              </label>
              <div className="flex gap-2">
                <Input
                  value={about.teamImage || ""}
                  onChange={(e) =>
                    setAbout((p) => ({ ...p, teamImage: e.target.value }))
                  }
                  placeholder="/assets/hero/Team.jpg or https://..."
                />
                <label className="inline-flex items-center justify-center px-3 rounded-md border bg-neutral-50 hover:bg-neutral-100 cursor-pointer shrink-0">
                  <Upload className="h-4 w-4" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      onImageUpload("teamImage", e.target.files?.[0])
                    }
                  />
                </label>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold">Team Description</label>
              <Textarea
                rows={3}
                value={about.teamDescription || ""}
                onChange={(e) =>
                  setAbout((p) => ({ ...p, teamDescription: e.target.value }))
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl">
        <CardContent className="p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold">
                Values Section Heading
              </label>
              <Input
                value={about.valuesHeading || ""}
                onChange={(e) =>
                  setAbout((p) => ({ ...p, valuesHeading: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="text-xs font-semibold">
                Global Reach Heading
              </label>
              <Input
                value={about.globalReachHeading || ""}
                onChange={(e) =>
                  setAbout((p) => ({
                    ...p,
                    globalReachHeading: e.target.value,
                  }))
                }
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase text-muted-foreground mb-2">
              Core Values Cards
            </p>
            <div className="grid md:grid-cols-3 gap-3">
              {(about.values || []).map((val, idx) => (
                <div
                  key={idx}
                  className="border rounded-xl p-3 space-y-2 bg-neutral-50/70"
                >
                  <Input
                    value={val.title}
                    onChange={(e) =>
                      updateCardList("values", idx, "title", e.target.value)
                    }
                    placeholder="Title"
                  />
                  <Textarea
                    rows={3}
                    value={val.description}
                    onChange={(e) =>
                      updateCardList(
                        "values",
                        idx,
                        "description",
                        e.target.value
                      )
                    }
                    placeholder="Description"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase text-muted-foreground mb-2">
              Global Reach Highlight Cards
            </p>
            <div className="grid md:grid-cols-3 gap-3">
              {(about.highlights || []).map((hl, idx) => (
                <div
                  key={idx}
                  className="border rounded-xl p-3 space-y-2 bg-neutral-50/70"
                >
                  <Input
                    value={hl.title}
                    onChange={(e) =>
                      updateCardList("highlights", idx, "title", e.target.value)
                    }
                    placeholder="Title"
                  />
                  <Textarea
                    rows={2}
                    value={hl.description}
                    onChange={(e) =>
                      updateCardList(
                        "highlights",
                        idx,
                        "description",
                        e.target.value
                      )
                    }
                    placeholder="Description"
                  />
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={isSaving} className="gap-1.5">
          <Save className="h-4 w-4" />
          {isSaving ? "Saving..." : "Save About Us Page"}
        </Button>
      </div>
    </form>
  );
}
