import { Link } from 'react-router-dom';
import { Plus, Star, Heart, Check } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../../contexts/CartContext.jsx';
import { formatINR } from '../../utils/format.js';
import { EgglessBadge } from '../common/UI.jsx';

export default function ProductCard({ product, isWishlisted, onToggleWishlist }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const handleAdd = (e) => {
    e.preventDefault();
    addItem(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  const outOfStock = product.stock_qty <= 0;

  return (
    <div className="card group flex flex-col overflow-hidden transition hover:shadow-card">
      <Link to={`/products/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-cream">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        {product.is_featured && (
          <span className="absolute left-3 top-3 rounded-full bg-cocoa/90 px-2.5 py-1 text-[11px] font-semibold text-bakery-gold">
            Bestseller
          </span>
        )}
        {onToggleWishlist && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleWishlist(product.id);
            }}
            aria-label="Toggle wishlist"
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-cocoa shadow hover:bg-white"
          >
            <Heart
              className={`h-4 w-4 ${isWishlisted ? 'fill-bakery-orange text-bakery-orange' : ''}`}
            />
          </button>
        )}
        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-cocoa/60 text-sm font-bold text-cream">
            Out of Stock
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <EgglessBadge isEggless={product.is_eggless} />
          {product.rating_avg > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-cocoa">
              <Star className="h-3.5 w-3.5 fill-bakery-gold text-bakery-gold" />
              {Number(product.rating_avg).toFixed(1)}
            </span>
          )}
        </div>

        <Link to={`/products/${product.slug}`} className="mt-2.5 block">
          <h3 className="line-clamp-1 font-display text-base font-bold text-cocoa group-hover:text-bakery-orange">
            {product.name}
          </h3>
        </Link>
        <p className="mt-1 line-clamp-2 text-xs text-bakery-charcoal/70">
          {product.short_description}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-cocoa">{formatINR(product.price)}</span>
              {product.compare_at_price > product.price && (
                <span className="text-xs text-bakery-charcoal/45 line-through">
                  {formatINR(product.compare_at_price)}
                </span>
              )}
            </div>
            {product.weight_label && (
              <span className="text-[11px] font-medium text-bakery-charcoal/55">
                {product.weight_label}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAdd}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              added
                ? 'bg-emerald-600 text-white'
                : 'bg-bakery-orange text-white hover:bg-bakery-orange-dark'
            } disabled:bg-stone-300 disabled:text-stone-500`}
          >
            {added ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {added ? 'Added' : 'Add'}
          </button>
        </div>
      </div>
    </div>
  );
}
