import { Star } from "lucide-react";

const RATING_TIERS = [
  { value: "", label: "Any rating", note: "Includes new hotels" },
  { value: "4.9", label: "Exceptional", note: "4.9+" },
  { value: "4.8", label: "Superb", note: "4.8+" },
  { value: "4.5", label: "Excellent", note: "4.5+" },
  { value: "4.0", label: "Very good", note: "4.0+" },
];

const StarRow = ({ score }) => (
  <span className="flex items-center gap-0.5" aria-hidden="true">
    {[1, 2, 3, 4, 5].map((i) => {
      const fill = Math.max(0, Math.min(1, score - (i - 1)));
      return (
        <span key={i} className="relative h-3.5 w-3.5">
          <Star className="absolute inset-0 h-3.5 w-3.5 text-neutral-300" />
          <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          </span>
        </span>
      );
    })}
  </span>
);

/**
 * Minimum guest rating filter. Each tier shows how many hotels qualify,
 * so guests never pick a tier that returns nothing without knowing.
 */
const RatingFilter = ({ ratings = [], value, onChange }) => {
  const countFor = (min) =>
    min ? ratings.filter((r) => (Number(r) || 0) >= Number(min)).length : ratings.length;

  return (
    <div className="space-y-2" role="radiogroup" aria-label="Minimum guest rating">
      <label className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
        Guest Rating
      </label>
      <div className="space-y-1.5">
        {RATING_TIERS.map((tier) => {
          const count = countFor(tier.value);
          const active = value === tier.value;
          const disabled = count === 0 && !active;
          return (
            <button
              key={tier.label}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => onChange(tier.value)}
              className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                active
                  ? "border-neutral-950 bg-neutral-950 text-white"
                  : disabled
                  ? "border-neutral-100 bg-neutral-50 text-neutral-400 cursor-not-allowed"
                  : "border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400"
              }`}
            >
              <span className="flex flex-col">
                <span className="text-sm font-semibold">{tier.label}</span>
                <span className="flex items-center gap-1.5">
                  {tier.value ? (
                    <StarRow score={Number(tier.value)} />
                  ) : null}
                  <span className={`text-[11px] ${active ? "text-neutral-300" : "text-neutral-500"}`}>
                    {tier.note}
                  </span>
                </span>
              </span>
              <span
                className={`text-xs font-semibold rounded-full px-2 py-0.5 ${
                  active ? "bg-amber-400 text-neutral-950" : "bg-neutral-100 text-neutral-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default RatingFilter;
