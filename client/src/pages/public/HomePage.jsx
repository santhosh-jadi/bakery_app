import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Sparkles,
  Truck,
  ShieldCheck,
  CakeSlice,
  MapPin,
  Phone,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import CategoryCard from '../../components/products/CategoryCard.jsx';
import ProductGrid from '../../components/products/ProductGrid.jsx';
import SearchBar from '../../components/common/SearchBar.jsx';
import OfferBanner from '../../components/common/OfferBanner.jsx';
import RatingStars from '../../components/common/RatingStars.jsx';

function parseTimeToHours(timeStr = '00:00') {
  const [h, m] = String(timeStr).split(':').map(Number);
  return (h || 0) + (m || 0) / 60;
}

function getSlotStatus(startTime, endTime) {
  const now = new Date();
  const current = now.getHours() + now.getMinutes() / 60;
  const start = parseTimeToHours(startTime);
  const end = parseTimeToHours(endTime);
  if (current >= start && current < end) {
    return { label: 'Open Now', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
  }
  if (current < start) {
    return { label: 'Upcoming', cls: 'bg-amber-100 text-amber-800 border-amber-200' };
  }
  return { label: 'Closed Today', cls: 'bg-stone-100 text-stone-600 border-stone-200' };
}

export default function HomePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [slots, setSlots] = useState([]);
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/catalog/categories'),
      api.get('/catalog/menu-slots'),
      api.get('/catalog/products'),
      api.get('/catalog/reviews/recent'),
    ])
      .then(([catRes, slotRes, prodRes, revRes]) => {
        setCategories(catRes.data.data || []);
        setSlots(slotRes.data.data || []);
        setProducts(prodRes.data.data || []);
        setReviews(revRes.data.data || []);
      })
      .catch(() => setError('Unable to load bakery catalog right now. Please refresh shortly.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!user) return setWishlistIds([]);
    api
      .get('/wishlist')
      .then((res) => setWishlistIds((res.data.data || []).map((p) => p.id)))
      .catch(() => {});
  }, [user]);

  const toggleWishlist = async (productId) => {
    if (!user) {
      showToast('Sign in to save items to your wishlist.', 'info');
      return;
    }
    const res = await api.post('/wishlist/toggle', { product_id: productId });
    setWishlistIds((prev) =>
      res.data.data.saved ? [...prev, productId] : prev.filter((id) => id !== productId)
    );
    showToast(res.data.data.saved ? 'Added to wishlist' : 'Removed from wishlist', 'success');
  };

  const featured = products.filter((p) => p.is_featured).slice(0, 4);
  const bestSellers = [...products]
    .sort((a, b) => Number(b.rating_avg || 0) - Number(a.rating_avg || 0))
    .slice(0, 4);
  const newArrivals = [...products]
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    .slice(0, 4);

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-cocoa text-cream">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20 lg:px-8">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-bakery-gold/40 bg-white/10 px-3.5 py-1 text-xs font-semibold text-bakery-gold">
              <Sparkles className="h-3.5 w-3.5" />
              Artisan Bakery • Baked Fresh Every Morning
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold leading-tight text-cream sm:text-5xl">
              Warm ovens, pure ingredients & cakes worth celebrating.
            </h1>
            <p className="mt-4 max-w-xl text-base text-cream/80">
              Morning breakfast, afternoon fast food, evening chai snacks, and handcrafted celebration cakes delivered fresh to your doorstep.
            </p>
            <div className="mt-6 max-w-lg">
              <SearchBar />
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/menu" className="btn-accent !px-6 !py-3">
                Explore Menu <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/custom-cakes"
                className="inline-flex items-center gap-2 rounded-xl border border-cream/30 bg-white/10 px-6 py-3 text-sm font-semibold text-cream hover:bg-white/20"
              >
                <CakeSlice className="h-4 w-4 text-bakery-gold" />
                Order Custom Cake
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap gap-6 text-xs font-semibold text-cream/80">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-bakery-gold" /> 45-min local delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-bakery-gold" /> Hygienic kitchen
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-bakery-gold" /> Free delivery over ₹499
              </span>
            </div>
          </div>

          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1000&q=85"
              alt="Shivam Bakery Signature Chocolate Truffle Cake"
              className="aspect-[4/3] w-full rounded-3xl object-cover shadow-2xl ring-1 ring-white/15"
            />
          </div>
        </div>
      </section>

      {error && (
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        </div>
      )}

      {/* Shop by Category */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold text-cocoa sm:text-3xl">Shop by Category</h2>
          <Link to="/menu" className="text-sm font-semibold text-bakery-orange hover:underline">
            View all →
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((cat) => (
            <CategoryCard key={cat.id} category={cat} />
          ))}
        </div>
      </section>

      {/* Featured / Today's Specials */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-bakery-orange">
              Fresh From the Oven
            </p>
            <h2 className="mt-1 text-2xl font-bold text-cocoa sm:text-3xl">Featured & Today’s Specials</h2>
          </div>
          <Link to="/specials" className="btn-secondary !py-2 !px-4 !text-xs">See All Specials</Link>
        </div>
        <div className="mt-6">
          <ProductGrid
            products={featured}
            loading={loading}
            wishlistIds={wishlistIds}
            onToggleWishlist={toggleWishlist}
          />
        </div>
      </section>

      {/* Best Sellers */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-bakery-orange">
              Customer Favorites
            </p>
            <h2 className="mt-1 text-2xl font-bold text-cocoa sm:text-3xl">Best Sellers</h2>
          </div>
          <Link to="/best-sellers" className="btn-secondary !py-2 !px-4 !text-xs">See All Best Sellers</Link>
        </div>
        <div className="mt-6">
          <ProductGrid
            products={bestSellers}
            loading={loading}
            wishlistIds={wishlistIds}
            onToggleWishlist={toggleWishlist}
          />
        </div>
      </section>

      {/* New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-bakery-orange">
              Just Added
            </p>
            <h2 className="mt-1 text-2xl font-bold text-cocoa sm:text-3xl">New Arrivals</h2>
          </div>
          <Link to="/menu" className="btn-secondary !py-2 !px-4 !text-xs">Browse Menu</Link>
        </div>
        <div className="mt-6">
          <ProductGrid
            products={newArrivals}
            loading={loading}
            wishlistIds={wishlistIds}
            onToggleWishlist={toggleWishlist}
          />
        </div>
      </section>

      {/* Dynamic Time-Based Menus from DB */}
      {slots.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-bakery-orange">
              Configurable Daily Schedule
            </p>
            <h2 className="mt-1 text-2xl font-bold text-cocoa sm:text-3xl">Time-Based Menus</h2>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {slots.map((slot) => {
              const avail = getSlotStatus(slot.start_time, slot.end_time);
              return (
                <div key={slot.id} className="card flex flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-cocoa/75">
                      <Clock className="h-3.5 w-3.5 text-bakery-orange" />
                      {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${avail.cls}`}>
                      {avail.label}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-cocoa">{slot.name}</h3>
                  <p className="mt-1 text-xs text-bakery-charcoal/70">{slot.description}</p>
                  <Link
                    to={`/menu?slot=${slot.slug}`}
                    className="mt-auto pt-4 text-xs font-bold text-bakery-orange hover:underline"
                  >
                    Browse items →
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Custom Cake Promo */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="card grid items-center gap-8 overflow-hidden p-7 sm:grid-cols-2 sm:p-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-bakery-orange">
              Made to Order
            </p>
            <h2 className="mt-2 text-2xl font-bold text-cocoa sm:text-3xl">
              Design Your Dream Celebration Cake
            </h2>
            <p className="mt-3 text-sm text-bakery-charcoal/75">
              Choose flavor, tiers, weight, eggless preference, frosting, custom message, and delivery slot.
            </p>
            <Link to="/custom-cakes" className="btn-primary mt-6">
              <CakeSlice className="h-4 w-4 text-bakery-gold" />
              Book a Custom Cake
            </Link>
          </div>
          <img
            src="https://images.unsplash.com/photo-1586788680434-30d324b2d46f?auto=format&fit=crop&w=900&q=80"
            alt="Custom red velvet celebration cake"
            loading="lazy"
            className="aspect-[16/10] w-full rounded-2xl object-cover"
          />
        </div>
      </section>

      {/* Festival Offers */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <OfferBanner />
      </section>

      {/* Customer Reviews (Dynamic from Database) */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-cocoa sm:text-3xl">Customer Reviews</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {reviews.slice(0, 3).map((rev) => (
              <div key={rev.id} className="card p-6 space-y-2.5">
                <RatingStars rating={rev.rating} />
                {rev.title && <p className="text-sm font-bold text-cocoa">{rev.title}</p>}
                <p className="text-sm text-bakery-charcoal/80">“{rev.comment}”</p>
                <p className="text-xs font-bold uppercase tracking-wide text-bakery-orange">
                  {rev.customer_name} • {rev.product_name}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bakery Info */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="card grid gap-6 bg-cream p-6 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-bakery-orange" />
            <div>
              <p className="text-sm font-bold text-cocoa">Visit SHIVAM BAKERY</p>
              <p className="text-xs text-bakery-charcoal/75">
                Shop 14, Main Market, Shivam Bakery Road, New Delhi 110001
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-bakery-orange" />
            <div>
              <p className="text-sm font-bold text-cocoa">Opening Hours</p>
              <p className="text-xs text-bakery-charcoal/75">Open Daily: 7:00 AM – 10:30 PM</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="mt-0.5 h-5 w-5 shrink-0 text-bakery-orange" />
            <div>
              <p className="text-sm font-bold text-cocoa">Order & Inquiries</p>
              <p className="text-xs text-bakery-charcoal/75">+91 98765 43210 • hello@shivambakery.in</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
