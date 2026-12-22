import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Clock } from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import ProductCard from '../../components/products/ProductCard.jsx';
import { Spinner, EmptyState } from '../../components/common/UI.jsx';

export default function MenuPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [slots, setSlots] = useState([]);
  const [products, setProducts] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loading, setLoading] = useState(true);

  const category = searchParams.get('category') || 'all';
  const slot = searchParams.get('slot') || 'all';
  const search = searchParams.get('search') || '';
  const eggless = searchParams.get('eggless') === 'true';
  const sort = searchParams.get('sort') || 'featured';

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === false) next.delete(key);
    else next.set(key, String(value));
    setSearchParams(next);
  };

  useEffect(() => {
    Promise.all([api.get('/catalog/categories'), api.get('/catalog/menu-slots')]).then(
      ([cRes, sRes]) => {
        setCategories(cRes.data.data || []);
        setSlots(sRes.data.data || []);
      }
    );
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .get('/catalog/products', {
        params: {
          category: category !== 'all' ? category : undefined,
          slot: slot !== 'all' ? slot : undefined,
          search: search || undefined,
          eggless: eggless ? 'true' : undefined,
          sort,
        },
      })
      .then((res) => setProducts(res.data.data || []))
      .finally(() => setLoading(false));
  }, [category, slot, search, eggless, sort]);

  useEffect(() => {
    if (!user) return setWishlistIds([]);
    api.get('/wishlist').then((res) => {
      setWishlistIds((res.data.data || []).map((p) => p.id));
    }).catch(() => {});
  }, [user]);

  const toggleWishlist = async (productId) => {
    if (!user) return;
    const res = await api.post('/wishlist/toggle', { product_id: productId });
    setWishlistIds((prev) =>
      res.data.data.saved ? [...prev, productId] : prev.filter((id) => id !== productId)
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-cocoa">Our Bakery Menu</h1>
          <p className="mt-1 text-sm text-bakery-charcoal/70">
            Filter by time-based menus, categories, or eggless preference.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-cocoa/50" />
          <input
            type="search"
            value={search}
            onChange={(e) => updateParam('search', e.target.value)}
            placeholder="Search cakes, puffs, sourdough..."
            className="input-field !pl-10"
          />
        </div>
      </div>

      {/* Time slot pills */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="mr-1 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-cocoa/60">
          <Clock className="h-3.5 w-3.5" /> Menu Slot:
        </span>
        <button
          onClick={() => updateParam('slot', 'all')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            slot === 'all' ? 'bg-cocoa text-cream' : 'bg-cream text-cocoa hover:bg-cream-deep'
          }`}
        >
          All Day
        </button>
        {slots.map((s) => (
          <button
            key={s.id}
            onClick={() => updateParam('slot', s.slug)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              slot === s.slug ? 'bg-cocoa text-cream' : 'bg-cream text-cocoa hover:bg-cream-deep'
            }`}
          >
            {s.name} ({s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)})
          </button>
        ))}
      </div>

      {/* Category & Filter bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cocoa/10 bg-white p-3.5 shadow-soft">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => updateParam('category', 'all')}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
              category === 'all' ? 'bg-bakery-orange text-white' : 'bg-cream-soft text-cocoa hover:bg-cream'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => updateParam('category', cat.slug)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                category === cat.slug
                  ? 'bg-bakery-orange text-white'
                  : 'bg-cream-soft text-cocoa hover:bg-cream'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-cocoa">
            <input
              type="checkbox"
              checked={eggless}
              onChange={(e) => updateParam('eggless', e.target.checked)}
              className="h-4 w-4 rounded border-cocoa/30 text-emerald-600 focus:ring-emerald-500"
            />
            Eggless Only
          </label>
          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="rounded-xl border border-cocoa/15 bg-cream-soft px-3 py-1.5 text-xs font-semibold text-cocoa focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      <div className="mt-7">
        {loading ? (
          <Spinner label="Fetching menu..." />
        ) : products.length === 0 ? (
          <EmptyState
            icon={SlidersHorizontal}
            title="No matching items found"
            description="Try clearing your search or choosing a different category or time slot."
            action={
              <button onClick={() => setSearchParams({})} className="btn-secondary">
                Reset Filters
              </button>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                isWishlisted={wishlistIds.includes(p.id)}
                onToggleWishlist={user ? toggleWishlist : null}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
