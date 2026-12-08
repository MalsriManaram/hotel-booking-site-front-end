import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  Clock,
  Landmark,
  Percent,
  Save,
  ShieldCheck,
} from "lucide-react";
import {
  useGetAdminFinanceSummaryQuery,
  useUpdatePlatformCommissionSettingsMutation,
  useUpdateAdminBankAndPayoutSettingsMutation,
} from "@/lib/api";
import { FormCardSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function AdminBankSettingsManager() {
  const { data, isLoading, isError, refetch } = useGetAdminFinanceSummaryQuery();

  const [updateDefaultRate, { isLoading: isSavingRate }] =
    useUpdatePlatformCommissionSettingsMutation();
  const [updateBankSettings, { isLoading: isSavingBank }] =
    useUpdateAdminBankAndPayoutSettingsMutation();

  const [defaultRateInput, setDefaultRateInput] = useState("");
  const [bankForm, setBankForm] = useState({
    bankName: "",
    branchName: "",
    accountName: "",
    accountNumber: "",
    swiftCode: "",
    instructions: "",
    paymentHoldHours: "",
    freeCancellationDays: "",
    payoutReleaseRule: "",
    payoutCycleHours: "",
    payoutGraceDays: "",
  });

  useEffect(() => {
    if (!data) return;
    if (data.defaultCommissionRate != null) {
      setDefaultRateInput(String(data.defaultCommissionRate));
    }
    setBankForm({
      bankName: data.bankDetails?.bankName || "",
      branchName: data.bankDetails?.branchName || "",
      accountName: data.bankDetails?.accountName || "",
      accountNumber: data.bankDetails?.accountNumber || "",
      swiftCode: data.bankDetails?.swiftCode || "",
      instructions: data.bankDetails?.instructions || "",
      paymentHoldHours:
        data.paymentHoldHours != null ? String(data.paymentHoldHours) : "",
      freeCancellationDays:
        data.freeCancellationDays != null
          ? String(data.freeCancellationDays)
          : "",
      payoutReleaseRule: data.payoutReleaseRule || "",
      payoutCycleHours:
        data.payoutCycleHours != null ? String(data.payoutCycleHours) : "",
      payoutGraceDays:
        data.payoutGraceDays != null ? String(data.payoutGraceDays) : "",
    });
  }, [data]);

  const handleSaveDefaultRate = async (e) => {
    e.preventDefault();
    try {
      const res = await updateDefaultRate({
        defaultCommissionRate: Number(defaultRateInput),
      }).unwrap();
      toast.success(res.message || "Platform commission rate updated");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update commission rate");
    }
  };

  const handleSaveBankSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await updateBankSettings({
        bankDetails: {
          bankName: bankForm.bankName,
          branchName: bankForm.branchName,
          accountName: bankForm.accountName,
          accountNumber: bankForm.accountNumber,
          swiftCode: bankForm.swiftCode,
          instructions: bankForm.instructions,
        },
        paymentHoldHours: Number(bankForm.paymentHoldHours),
        freeCancellationDays: Number(bankForm.freeCancellationDays),
        payoutReleaseRule: bankForm.payoutReleaseRule,
        payoutCycleHours: Number(bankForm.payoutCycleHours),
        payoutGraceDays: Number(bankForm.payoutGraceDays),
      }).unwrap();
      toast.success(res.message || "Bank & payout policy settings saved");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save bank settings");
    }
  };

  if (isLoading || (!isError && !data)) {
    return <FormCardSkeleton fields={6} />;
  }

  return (
    <div className="w-full space-y-4">
      {isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-red-900">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            Could not load bank details and policy settings from the server.
          </span>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      {/* Top Row: Official Receiving Bank Account + Commission & Settlement Policy */}
      <form onSubmit={handleSaveBankSettings} className="space-y-4">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* StayLux Receiving Bank Account (7 cols) */}
          <Card className="xl:col-span-7 rounded-xl bg-white border-neutral-200/90 shadow-xs">
            <CardContent className="p-5 space-y-3.5">
              <div className="pb-2.5 border-b border-neutral-100">
                <h3 className="text-sm font-bold flex items-center gap-2 text-neutral-950">
                  <Landmark className="h-4 w-4 text-amber-600 shrink-0" />
                  StayLux Official Receiving Bank Account
                </h3>
                <p className="text-[11px] text-neutral-500 mt-0.5">
                  Displayed to guests immediately after placing a booking so
                  they can transfer funds to StayLux Admin for verification.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-neutral-700 block mb-1">
                    Bank Name *
                  </label>
                  <Input
                    required
                    className="h-9 text-xs bg-white"
                    value={bankForm.bankName}
                    onChange={(e) =>
                      setBankForm((p) => ({ ...p, bankName: e.target.value }))
                    }
                    placeholder="e.g. Commercial Bank of Ceylon"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-700 block mb-1">
                    Branch Name
                  </label>
                  <Input
                    className="h-9 text-xs bg-white"
                    value={bankForm.branchName}
                    onChange={(e) =>
                      setBankForm((p) => ({ ...p, branchName: e.target.value }))
                    }
                    placeholder="e.g. Colombo 03 Corporate Branch"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-neutral-700 block mb-1">
                    Account Holder Name *
                  </label>
                  <Input
                    required
                    className="h-9 text-xs bg-white"
                    value={bankForm.accountName}
                    onChange={(e) =>
                      setBankForm((p) => ({
                        ...p,
                        accountName: e.target.value,
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-700 block mb-1">
                    Account Number *
                  </label>
                  <Input
                    required
                    className="h-9 text-xs bg-white font-mono"
                    value={bankForm.accountNumber}
                    onChange={(e) =>
                      setBankForm((p) => ({
                        ...p,
                        accountNumber: e.target.value,
                      }))
                    }
                    placeholder="e.g. 1000-4567-8901"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-700 block mb-1">
                    SWIFT / BIC Code (Optional)
                  </label>
                  <Input
                    className="h-9 text-xs bg-white font-mono"
                    value={bankForm.swiftCode}
                    onChange={(e) =>
                      setBankForm((p) => ({ ...p, swiftCode: e.target.value }))
                    }
                    placeholder="e.g. CCEYLKLX"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-neutral-700 block mb-1">
                    Guest Bank Transfer Instructions
                  </label>
                  <Textarea
                    rows={3}
                    className="text-xs bg-white"
                    value={bankForm.instructions}
                    onChange={(e) =>
                      setBankForm((p) => ({
                        ...p,
                        instructions: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Hold, Refund & 24h Payout Schedule Policy (5 cols) */}
          <div className="xl:col-span-5 space-y-4">
            <Card className="rounded-xl bg-white border-neutral-200/90 shadow-xs">
              <CardContent className="p-5 space-y-3.5">
                <div className="pb-2.5 border-b border-neutral-100">
                  <h3 className="text-sm font-bold flex items-center gap-2 text-neutral-950">
                    <Clock className="h-4 w-4 text-emerald-600 shrink-0" />
                    Hold, Refund &amp; 24h Payout Schedule
                  </h3>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    Controls room hold expiry, guest refund eligibility, and the
                    24-hour partner settlement SLA.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-neutral-700 block mb-1">
                      Unpaid Hold Expiry (Hours)
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={168}
                      className="h-9 text-xs bg-white tabular-nums"
                      value={bankForm.paymentHoldHours}
                      onChange={(e) =>
                        setBankForm((p) => ({
                          ...p,
                          paymentHoldHours: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-neutral-700 block mb-1">
                      Free Refund Cutoff (Days)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      max={60}
                      className="h-9 text-xs bg-white tabular-nums"
                      value={bankForm.freeCancellationDays}
                      onChange={(e) =>
                        setBankForm((p) => ({
                          ...p,
                          freeCancellationDays: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-neutral-700 block mb-1">
                    Hotel Payout Release Milestone
                  </label>
                  <Select
                    value={bankForm.payoutReleaseRule}
                    onValueChange={(v) =>
                      setBankForm((p) => ({ ...p, payoutReleaseRule: v }))
                    }
                  >
                    <SelectTrigger className="h-9 text-xs bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="within_24h">
                        Immediate (Send Within 24h Payout Cycle)
                      </SelectItem>
                      <SelectItem value="after_cancel_cutoff">
                        After Guest Cancel Cutoff (6d pre-arrival)
                      </SelectItem>
                      <SelectItem value="after_checkin">
                        1 Day After Guest Check-In
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-neutral-700 block mb-1">
                    Admin Payout Cycle SLA (Hours — Default 24h)
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={720}
                    className="h-9 text-xs bg-white tabular-nums"
                    value={bankForm.payoutCycleHours}
                    onChange={(e) =>
                      setBankForm((p) => ({
                        ...p,
                        payoutCycleHours: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="pt-2 border-t border-neutral-100 flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isSavingBank}
                    className="h-9 px-4 bg-neutral-950 hover:bg-neutral-800 text-white gap-1.5 rounded-lg text-xs font-semibold"
                  >
                    <Save className="h-3.5 w-3.5 text-amber-400" />
                    {isSavingBank ? "Saving..." : "Save Bank & Policy Settings"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>

      {/* Default Website Commission Rate Card */}
      <Card className="rounded-xl bg-white border-neutral-200/90 shadow-xs">
        <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold flex items-center gap-2 text-neutral-950">
              <ShieldCheck className="h-4 w-4 text-violet-600" />
              Platform Default Commission Rate
            </h3>
            <p className="text-xs text-neutral-500">
              Applied to all new bookings unless a hotel has a custom commission
              override set in <strong>Hotel Payouts</strong>.
            </p>
          </div>

          <form
            onSubmit={handleSaveDefaultRate}
            className="flex items-center gap-2 shrink-0 bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2"
          >
            <Percent className="h-4 w-4 text-amber-600 shrink-0" />
            <span className="text-xs font-semibold whitespace-nowrap">
              Default Cut %:
            </span>
            <Input
              type="number"
              step="0.5"
              min={0}
              max={50}
              value={defaultRateInput}
              onChange={(e) => setDefaultRateInput(e.target.value)}
              className="h-8 w-20 text-xs bg-white tabular-nums"
            />
            <Button
              type="submit"
              size="sm"
              disabled={isSavingRate}
              className="h-8 text-xs px-3 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white"
            >
              {isSavingRate ? "Saving..." : "Save %"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
