import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  Cpu,
  Gauge,
  PowerOff,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  useGetAdminAiSettingsQuery,
  useUpdateAdminAiSettingsMutation,
} from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { FormCardSkeleton } from "@/components/common/skeletons";

const AI_MODE_OPTIONS = [
  {
    id: "auto",
    title: "Auto (Adaptive)",
    badge: "Recommended",
    icon: Sparkles,
    description:
      "Uses 0 tokens for simple/structured queries, Lite model for standard recommendations, and automatically upgrades to Flash when guests ask harder questions (comparisons, custom trip plans, 3+ constraints). Automatically conserves budget above 80%.",
  },
  {
    id: "minimal",
    title: "Minimal (Max Savings)",
    badge: "Lowest Cost",
    icon: Gauge,
    description:
      "Always uses the cheapest Lite model with strict output caps and never escalates to Flash. Skips embeddings on short queries.",
  },
  {
    id: "full",
    title: "Full Quality",
    badge: "Richest Context",
    icon: Zap,
    description:
      "Always runs Flash with top-6 hotel context (rooms & policies), semantic embeddings on all searches, and AI summaries on 1+ reviews.",
  },
  {
    id: "off",
    title: "Off (0 Tokens)",
    badge: "Local Only",
    icon: PowerOff,
    description:
      "Disables all Gemini API calls immediately. Search, Concierge, and review highlights continue working with zero-token local NLP.",
  },
];

const AdminAiBudgetManager = () => {
  const { data, isLoading, isError, refetch } = useGetAdminAiSettingsQuery();
  const [updateAiSettings, { isLoading: isSaving }] =
    useUpdateAdminAiSettingsMutation();

  const [selectedMode, setSelectedMode] = useState("auto");
  const [dailyLimit, setDailyLimit] = useState("200");

  useEffect(() => {
    if (!data) return;
    setSelectedMode(data.aiMode || "auto");
    setDailyLimit(String(data.dailyAiCallLimit ?? 200));
  }, [data]);

  if (isLoading) {
    return <FormCardSkeleton fields={4} />;
  }

  const usage = data?.usage || {};
  const callsToday = Number(usage.callsToday) || 0;
  const limitNum = Number(data?.dailyAiCallLimit) || 0;
  const pct = Number(usage.budgetPercent) || 0;

  const handleSave = async (overrideMode = null) => {
    const nextMode = overrideMode || selectedMode;
    try {
      const res = await updateAiSettings({
        aiMode: nextMode,
        dailyAiCallLimit: Math.max(0, Number(dailyLimit) || 0),
      }).unwrap();
      setSelectedMode(res.aiMode);
      toast.success(res.message || "AI budget settings saved");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update AI budget settings");
    }
  };

  return (
    <div className="space-y-6">
      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-red-900">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            Could not load live AI budget settings from the server.
          </span>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}
      {/* Live Daily Usage & Auto-Guard Card */}
      <Card className="rounded-2xl bg-neutral-950 text-white border border-amber-500/25">
        <CardContent className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.2em] text-amber-400 font-semibold flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5" /> Live AI Token Budget (UTC{" "}
                {usage.dateUtc || "Today"})
              </p>
              <h2 className="text-2xl font-bold">
                {callsToday.toLocaleString()}
                {limitNum > 0 ? ` / ${limitNum.toLocaleString()}` : ""} Gemini
                calls today
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge className="bg-amber-400 text-neutral-950 font-semibold capitalize">
                Mode: {data?.aiMode || "auto"}
              </Badge>
              {usage.budgetExhausted ? (
                <Badge className="bg-red-600 text-white">
                  Daily Cap Reached · Auto-Switched to Local
                </Badge>
              ) : usage.conserveBudget ? (
                <Badge className="bg-amber-600 text-white">
                  &ge;80% Used · Conserving on Lite
                </Badge>
              ) : (
                <Badge className="bg-emerald-600 text-white gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {data?.geminiKeyConfigured
                    ? "Active & Protected"
                    : "Local Fallback (No API Key)"}
                </Badge>
              )}
            </div>
          </div>

          {limitNum > 0 && (
            <div className="space-y-1.5">
              <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    pct >= 100
                      ? "bg-red-500"
                      : pct >= 80
                      ? "bg-amber-400"
                      : "bg-emerald-400"
                  }`}
                  style={{ width: `${Math.min(100, pct)}%` }}
                />
              </div>
              <div className="flex flex-wrap justify-between text-xs text-neutral-300 gap-2">
                <span>
                  Lite: <strong>{usage.liteCallsToday || 0}</strong> • Flash
                  (Hard Qs): <strong>{usage.flashCallsToday || 0}</strong> •
                  Embeddings: <strong>{usage.embeddingCallsToday || 0}</strong>
                </span>
                <span>
                  {usage.remainingCalls !== null
                    ? `${usage.remainingCalls} calls remaining today`
                    : "Unlimited"}
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* One-Click Mode Switcher */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {AI_MODE_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = selectedMode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={isSaving}
              onClick={() => {
                setSelectedMode(opt.id);
                handleSave(opt.id);
              }}
              className={`text-left rounded-2xl border p-5 transition-all space-y-2 ${
                active
                  ? "border-2 border-neutral-950 bg-amber-50/60 shadow-sm"
                  : "border-neutral-200 bg-white hover:border-neutral-400"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-base flex items-center gap-2 text-neutral-950">
                  <Icon className="h-4 w-4 text-amber-600" />
                  {opt.title}
                </span>
                <Badge
                  variant={active ? "default" : "secondary"}
                  className={active ? "bg-neutral-950 text-amber-300" : ""}
                >
                  {active ? "Active" : opt.badge}
                </Badge>
              </div>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {opt.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Daily Hard Safety Cap */}
      <Card className="rounded-2xl bg-white">
        <CardContent className="p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <h3 className="font-bold text-base">Daily AI Call Safety Cap</h3>
            <p className="text-xs text-neutral-600">
              Maximum Gemini API calls allowed per UTC day across Concierge,
              Search Embeddings, and Review Summaries. At 80% Auto mode stays on
              Lite; at 100% the site gracefully switches to 0-token local mode
              until midnight UTC. Set <strong>0</strong> for unlimited.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Input
              type="number"
              min={0}
              max={50000}
              value={dailyLimit}
              onChange={(e) => setDailyLimit(e.target.value)}
              className="w-32"
            />
            <Button
              type="button"
              disabled={isSaving}
              onClick={() => handleSave()}
              className="bg-neutral-950 hover:bg-neutral-800 text-white"
            >
              {isSaving ? "Saving..." : "Save Cap"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminAiBudgetManager;
