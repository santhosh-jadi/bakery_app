import { Link } from 'react-router-dom';
import { X, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../../contexts/CartContext.jsx';
import { formatINR } from '../../utils/format.js';
import QuantitySelector from './QuantitySelector.jsx';

export default function CartDrawer({ open, onClose }) {
  const { items, subtotal, updateQuantity, removeItem } = useCart();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <aside
        className="flex h-full w-full max-w-md flex-col bg-cream-soft shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        aria-label="Shopping cart drawer"
      >
        <div className="flex items-center justify-between border-b border-cocoa/10 px-5 py-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-cocoa">
            <ShoppingBag className="h-5 w-5 text-bakery-orange" />
            Your Basket ({items.reduce((s, i) => s + i.quantity, 0)})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="rounded-lg p-1.5 text-cocoa/60 hover:bg-cream"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-12 w-12 text-cocoa/25" />
              <p className="mt-3 text-base font-bold text-cocoa">Your cart is empty</p>
              <p className="mt-1 text-xs text-bakery-charcoal/65">
                Add freshly baked treats to start your order.
              </p>
              <Link to="/menu" onClick={onClose} className="btn-accent mt-5">
                Browse Menu
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="flex items-center gap-3 rounded-2xl border border-cocoa/10 bg-white p-3"
                >
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="h-16 w-16 rounded-xl object-cover bg-cream"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-cocoa">{product.name}</p>
                    <p className="text-xs font-semibold text-bakery-orange">
                      {formatINR(product.price)}
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <QuantitySelector
                        value={quantity}
                        max={product.stock_qty || 50}
                        onChange={(q) => updateQuantity(product.id, q)}
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="p-1 text-cocoa/45 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-cocoa/10 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between text-base font-bold text-cocoa">
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            <Link to="/cart" onClick={onClose} className="btn-accent w-full py-3">
              Proceed to Checkout
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
