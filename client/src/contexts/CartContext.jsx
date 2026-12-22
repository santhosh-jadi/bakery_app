import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);
const STORAGE_KEY = 'sb_cart_v1';

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Persist guest cart locally
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  // Sync with database cart when authenticated
  const syncFromServer = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get('/cart');
      const serverItems = (res.data.data || []).map((row) => ({
        product: row.product,
        quantity: row.quantity,
      }));
      if (serverItems.length > 0) {
        setItems(serverItems);
      }
    } catch {
      // Keep local cart gracefully if offline
    }
  }, [user]);

  useEffect(() => {
    syncFromServer();
  }, [syncFromServer]);

  const addItem = (product, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: Math.min(product.stock_qty || 50, i.quantity + quantity) }
            : i
        );
      }
      return [...prev, { product, quantity }];
    });
    if (user) {
      api.post('/cart', { product_id: product.id, quantity }).catch(() => {});
    }
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, quantity } : i))
    );
  };

  const removeItem = (productId) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
    if (user) {
      api.delete(`/cart/${productId}`).catch(() => {});
    }
  };

  const clearCart = () => setItems([]);

  const itemCount = items.reduce((s, i) => s + i.quantity, 0);
  const subtotal = Number(
    items.reduce((s, i) => s + Number(i.product.price) * i.quantity, 0).toFixed(2)
  );

  return (
    <CartContext.Provider
      value={{ items, addItem, updateQuantity, removeItem, clearCart, itemCount, subtotal }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
