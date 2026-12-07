import { useEffect, useMemo, useState } from "react";
import { useCurrency } from "@/lib/currency";

const BUCKETS = 14;

/**
 * Dual-thumb price range filter with a price-distribution histogram.
 * Values are always USD (backend currency); labels follow the active display currency.
 * `value` is [min, max]; changes are debounced before calling `onChange`.
 */
const PriceRangeFilter = ({ prices = [], bounds, value, onChange }) => {
  const { formatPrice } = useCurrency();
  const [lo, hi] = bounds;
  const step = hi - lo > 400 ? 10 : 5;
  const [draft, setDraft] = useState(value);

  // Keep the slider in sync when filters are changed elsewhere (AI search, reset, chips)
  useEffect(() => {
    setDraft(value);
  }, [value[0], value[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  // Debounce commits so dragging doesn't fire a request per pixel
  useEffect(() => {
    if (draft[0] === value[0] && draft[1] === value[1]) return;
    const t = setTimeout(() => onChange(draft), 350);
    return () => clearTimeout(t);
  }, [draft]); // eslint-disable-line react-hooks/exhaustive-deps

  const histogram = useMemo(() => {
    const counts = new Array(BUCKETS).fill(0);
    const span = Math.max(1, hi - lo);
    for (const p of prices) {
      const idx = Math.min(BUCKETS - 1, Math.max(0, Math.floor(((p - lo) / span) * BUCKETS)));
      counts[idx] += 1;
    }
    const peak = Math.max(1, ...counts);
    return counts.map((c, i) => ({
      count: c,
      height: c === 0 ? 6 : 18 + (c / peak) * 82,
      from: lo + (span / BUCKETS) * i,
      to: lo + (span / BUCKETS) * (i + 1),
    }));
  }, [prices, lo, hi]);

  const pct = (v) => ((v - lo) / Math.max(1, hi - lo)) * 100;
  const matching = prices.filter((p) => p >= draft[0] && p <= draft[1]).length;

  const third = Math.round((hi - lo) / 3 / step) * step;
  const presets = [
    { label: "Value", range: [lo, lo + third] },
    { label: "Mid-range", range: [lo + third, hi - third] },
    { label: "Premium", range: [hi - third, hi] },
  ];
  const isFull = draft[0] <= lo && draft[1] >= hi;

  const setMin = (v) => setDraft([Math.min(Number(v), draft[1] - step), draft[1]]);
  const setMax = (v) => setDraft([draft[0], Math.max(Number(v), draft[0] + step)]);

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
          Nightly Rate
        </label>
        <span className="text-[11px] text-neutral-500">
          {matching} of {prices.length} hotels
        </span>
      </div>

      {/* Histogram */}
      <div className="flex items-end gap-[3px] h-14 px-[10px]" aria-hidden="true">
        {histogram.map((b, i) => {
          const inRange = b.to > draft[0] && b.from < draft[1];
          return (
            <div
              key={i}
              title={`${formatPrice(b.from)} – ${formatPrice(b.to)}: ${b.count} hotel${b.count === 1 ? "" : "s"}`}
              className={`flex-1 rounded-t-sm transition-colors ${
                inRange ? "bg-amber-400" : "bg-neutral-200"
              }`}
              style={{ height: `${b.height}%` }}
            />
          );
        })}
      </div>

      {/* Dual slider */}
      <div className="relative h-5 mx-[10px]">
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-neutral-200" />
        <div
          className="absolute top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-neutral-950"
          style={{ left: `${pct(draft[0])}%`, right: `${100 - pct(draft[1])}%` }}
        />
        <input
          type="range"
          min={lo}
          max={hi}
          step={step}
          value={draft[0]}
          onChange={(e) => setMin(e.target.value)}
          aria-label="Minimum nightly rate"
          className="range-thumb z-20"
        />
        <input
          type="range"
          min={lo}
          max={hi}
          step={step}
          value={draft[1]}
          onChange={(e) => setMax(e.target.value)}
          aria-label="Maximum nightly rate"
          className="range-thumb z-20"
        />
      </div>

      {/* Min / Max readouts */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-neutral-200 px-3 py-2">
          <span className="block text-[10px] uppercase tracking-wider text-neutral-500">Min</span>
          <span className="text-sm font-semibold text-neutral-950">{formatPrice(draft[0])}</span>
        </div>
        <div className="rounded-xl border border-neutral-200 px-3 py-2 text-right">
          <span className="block text-[10px] uppercase tracking-wider text-neutral-500">Max</span>
          <span className="text-sm font-semibold text-neutral-950">
            {formatPrice(draft[1])}
            {draft[1] >= hi ? "+" : ""}
          </span>
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-1.5">
        {presets.map((p) => {
          const active = draft[0] === p.range[0] && draft[1] === p.range[1];
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => setDraft(p.range)}
              className={`text-[11px] px-2.5 py-1 rounded-full border font-medium transition-colors ${
                active
                  ? "bg-amber-50 border-amber-500 text-amber-950"
                  : "bg-white border-neutral-200 text-neutral-600 hover:border-neutral-400"
              }`}
            >
              {p.label}
            </button>
          );
        })}
        {!isFull && (
          <button
            type="button"
            onClick={() => setDraft([lo, hi])}
            className="text-[11px] px-2.5 py-1 rounded-full font-semibold text-amber-700 hover:underline"
          >
            Any price
          </button>
        )}
      </div>
    </div>
  );
};

export default PriceRangeFilter;
