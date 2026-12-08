import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const TONE_META = {
  default: {
    icon: HelpCircle,
    iconBg: "bg-neutral-100 text-neutral-700 border-neutral-200",
    btnClass: "bg-neutral-950 hover:bg-neutral-800 text-white",
  },
  success: {
    icon: CheckCircle2,
    iconBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
    btnClass: "bg-emerald-600 hover:bg-emerald-700 text-white",
  },
  warning: {
    icon: AlertTriangle,
    iconBg: "bg-amber-50 text-amber-700 border-amber-200",
    btnClass: "bg-amber-600 hover:bg-amber-700 text-white",
  },
  danger: {
    icon: ShieldAlert,
    iconBg: "bg-red-50 text-red-700 border-red-200",
    btnClass: "bg-red-600 hover:bg-red-700 text-white",
  },
};

export default function ActionPromptDialog({
  open,
  onOpenChange,
  title,
  description,
  tone = "default",
  inputType = "text", // "text" | "number" | "textarea" | "none"
  inputLabel = "",
  inputPlaceholder = "",
  inputHelper = "",
  initialValue = "",
  required = false,
  min,
  max,
  step,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  isSubmitting = false,
  onConfirm,
}) {
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    if (open) {
      setValue(initialValue ?? "");
    }
  }, [open, initialValue]);

  const meta = TONE_META[tone] || TONE_META.default;
  const Icon = meta.icon;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (inputType !== "none" && required && !String(value).trim()) {
      return;
    }
    if (onConfirm) {
      await onConfirm(inputType === "none" ? true : String(value));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl p-5 gap-4 bg-white">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader className="space-y-2 text-left">
            <div className="flex items-start gap-3">
              <div
                className={`h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${meta.iconBg}`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 space-y-1">
                <DialogTitle className="text-base font-bold text-neutral-950 leading-snug">
                  {title}
                </DialogTitle>
                {description && (
                  <DialogDescription className="text-xs text-neutral-600 leading-relaxed">
                    {description}
                  </DialogDescription>
                )}
              </div>
            </div>
          </DialogHeader>

          {inputType !== "none" && (
            <div className="space-y-1.5">
              {inputLabel && (
                <label className="text-xs font-semibold text-neutral-700 block">
                  {inputLabel}
                  {required && <span className="text-red-500 ml-0.5">*</span>}
                </label>
              )}
              {inputType === "textarea" ? (
                <Textarea
                  rows={3}
                  autoFocus
                  required={required}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={inputPlaceholder}
                  className="text-xs bg-white rounded-lg"
                />
              ) : (
                <Input
                  type={inputType}
                  autoFocus
                  required={required}
                  min={min}
                  max={max}
                  step={step}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={inputPlaceholder}
                  className="h-9 text-xs bg-white rounded-lg"
                />
              )}
              {inputHelper && (
                <p className="text-[11px] text-neutral-500">{inputHelper}</p>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
              className="h-9 rounded-lg text-xs"
            >
              {cancelLabel}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={
                isSubmitting ||
                (inputType !== "none" && required && !String(value).trim())
              }
              className={`h-9 px-4 rounded-lg text-xs font-semibold ${meta.btnClass}`}
            >
              {isSubmitting ? "Processing..." : confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
