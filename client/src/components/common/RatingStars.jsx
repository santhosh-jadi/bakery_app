import { Star } from 'lucide-react';

export default function RatingStars({ rating = 0, count, size = 'sm' }) {
  const rounded = Math.round(Number(rating) * 2) / 2;
  const iconCls = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <div className="inline-flex items-center gap-1" aria-label={`Rated ${rating} out of 5`}>
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${iconCls} ${
              star <= rounded
                ? 'fill-bakery-gold text-bakery-gold'
                : 'fill-transparent text-cocoa/25'
            }`}
          />
        ))}
      </div>
      <span className="text-xs font-semibold text-cocoa">{Number(rating).toFixed(1)}</span>
      {count !== undefined && (
        <span className="text-xs text-bakery-charcoal/55">({count})</span>
      )}
    </div>
  );
}
