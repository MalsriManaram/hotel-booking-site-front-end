import { Save } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function ContactUsContentForm({
  contact,
  setContact,
  onSubmit,
  isSaving,
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Card className="rounded-2xl">
        <CardContent className="p-6 space-y-4">
          <h3 className="font-bold text-base">
            Contact Header &amp; Direct Support Details
          </h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold">Eyebrow Label</label>
              <Input
                value={contact.eyebrow || ""}
                onChange={(e) =>
                  setContact((p) => ({ ...p, eyebrow: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="text-xs font-semibold">Page Headline *</label>
              <Input
                required
                value={contact.headline || ""}
                onChange={(e) =>
                  setContact((p) => ({ ...p, headline: e.target.value }))
                }
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold">Page Subtitle</label>
            <Textarea
              rows={2}
              value={contact.subtitle || ""}
              onChange={(e) =>
                setContact((p) => ({ ...p, subtitle: e.target.value }))
              }
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold">Support Email *</label>
              <Input
                required
                type="email"
                value={contact.email || ""}
                onChange={(e) =>
                  setContact((p) => ({ ...p, email: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="text-xs font-semibold">Support Phone *</label>
              <Input
                required
                value={contact.phone || ""}
                onChange={(e) =>
                  setContact((p) => ({ ...p, phone: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="text-xs font-semibold">WhatsApp Number *</label>
              <Input
                required
                value={contact.whatsappNumber || ""}
                onChange={(e) =>
                  setContact((p) => ({ ...p, whatsappNumber: e.target.value }))
                }
                placeholder="+94771231234"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold">Office Address</label>
              <Input
                value={contact.address || ""}
                onChange={(e) =>
                  setContact((p) => ({ ...p, address: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="text-xs font-semibold">Map Location Query</label>
              <Input
                value={contact.mapLocation || ""}
                onChange={(e) =>
                  setContact((p) => ({ ...p, mapLocation: e.target.value }))
                }
                placeholder="Colombo, Sri Lanka"
              />
            </div>
            <div>
              <label className="text-xs font-semibold">Map Pin Title</label>
              <Input
                value={contact.mapTitle || ""}
                onChange={(e) =>
                  setContact((p) => ({ ...p, mapTitle: e.target.value }))
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl">
        <CardContent className="p-6 space-y-4">
          <h3 className="font-bold text-base">
            Support Callout &amp; Social Media Links
          </h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold">
                Support Card Heading
              </label>
              <Input
                value={contact.supportTitle || ""}
                onChange={(e) =>
                  setContact((p) => ({ ...p, supportTitle: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="text-xs font-semibold">Response Time Note</label>
              <Input
                value={contact.responseTimeNote || ""}
                onChange={(e) =>
                  setContact((p) => ({
                    ...p,
                    responseTimeNote: e.target.value,
                  }))
                }
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold">Help Callout Title</label>
              <Input
                value={contact.calloutTitle || ""}
                onChange={(e) =>
                  setContact((p) => ({ ...p, calloutTitle: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="text-xs font-semibold">
                Support Card Subtitle
              </label>
              <Input
                value={contact.supportSubtitle || ""}
                onChange={(e) =>
                  setContact((p) => ({ ...p, supportSubtitle: e.target.value }))
                }
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold">
              Help Callout Description
            </label>
            <Textarea
              rows={2}
              value={contact.calloutDescription || ""}
              onChange={(e) =>
                setContact((p) => ({
                  ...p,
                  calloutDescription: e.target.value,
                }))
              }
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {["facebook", "twitter", "instagram", "linkedin"].map((net) => (
              <div key={net}>
                <label className="text-xs font-semibold capitalize">
                  {net} URL
                </label>
                <Input
                  value={contact.socials?.[net] || ""}
                  onChange={(e) =>
                    setContact((p) => ({
                      ...p,
                      socials: { ...(p.socials || {}), [net]: e.target.value },
                    }))
                  }
                  placeholder={`https://${net}.com/...`}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={isSaving} className="gap-1.5">
          <Save className="h-4 w-4" />
          {isSaving ? "Saving..." : "Save Contact Us & Footer"}
        </Button>
      </div>
    </form>
  );
}
