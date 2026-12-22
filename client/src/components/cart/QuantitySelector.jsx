export default function QuantitySelector({ value, min = 0, max = 50, onChange }) {
  return (
    <div className="inline-flex items-center rounded-xl border border-cocoa/20 bg-cream-soft">
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        className="px-2.5 py-1 text-base font-bold text-cocoa hover:text-bakery-orange disabled:opacity-40"
      >
        −
      </button>
      <span className="w-7 text-center text-sm font-semibold text-cocoa">{value}</span>
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className="px-2.5 py-1 text-base font-bold text-cocoa hover:text-bakery-orange disabled:opacity-40"
      >
        +
      </button>
    </div>
  );
}
