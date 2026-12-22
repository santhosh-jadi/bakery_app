import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Star, ShoppingBag, Clock, CheckCircle2, Heart } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api.js';
import { useCart } from '../../contexts/CartContext.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { formatINR, formatDate } from '../../utils/format.js';
import { Spinner, EgglessBadge, Alert } from '../../components/common/UI.jsx';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { addItem } = useCart();
  const { user } = useAuth();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [feedback, setFeedback] = useState(null);

  const loadProduct = () => {
    setLoading(true);
    api
      .get(`/catalog/products/${slug}`)
      .then((res) => setProduct(res.data.data))
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProduct();
  }, [slug]);

  const submitReview = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await api.post('/reviews', { product_id: product.id, ...reviewForm });
      setReviewForm({ rating: 5, title: '', comment: '' });
      setFeedback({ type: 'success', message: 'Thank you! Your review has been published.' });
      loadProduct();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  if (loading) return <Spinner label="Loading product details..." />;
  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-cocoa">Product not found</h2>
        <Link to="/menu" className="btn-primary mt-4">
          Back to Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/menu"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-cocoa/75 hover:text-bakery-orange"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Menu
      </Link>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="overflow-hidden rounded-3xl border border-cocoa/10 bg-cream shadow-soft">
          <img
            src={product.image_url}
            alt={product.name}
            className="aspect-[4/3] h-full w-full object-cover"
          />
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold text-cocoa">
              {product.category_name}
            </span>
            <EgglessBadge isEggless={product.is_eggless} />
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-cocoa/75">
              <Clock className="h-3.5 w-3.5 text-bakery-orange" />
              Prep: {product.prep_time_mins} mins
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-bold text-cocoa">{product.name}</h1>

          <div className="mt-2 flex items-center gap-2 text-sm">
            <Star className="h-4 w-4 fill-bakery-gold text-bakery-gold" />
            <span className="font-bold text-cocoa">
              {product.rating_avg > 0 ? Number(product.rating_avg).toFixed(1) : 'New'}
            </span>
            <span className="text-bakery-charcoal/60">({product.rating_count} reviews)</span>
          </div>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-cocoa">{formatINR(product.price)}</span>
            {product.compare_at_price > product.price && (
              <span className="text-base text-bakery-charcoal/45 line-through">
                {formatINR(product.compare_at_price)}
              </span>
            )}
            {product.weight_label && (
              <span className="text-sm font-medium text-bakery-charcoal/60">
                / {product.weight_label}
              </span>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-bakery-charcoal/80">
            {product.description || product.short_description}
          </p>

          <p className="mt-4 text-xs font-semibold text-emerald-700">
            {product.stock_qty > 0
              ? `In stock (${product.stock_qty} available)`
              : 'Currently out of stock'}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-xl border border-cocoa/20 bg-white">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2.5 text-lg font-bold text-cocoa"
              >
                −
              </button>
              <span className="w-8 text-center text-sm font-bold">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(product.stock_qty || 10, q + 1))}
                className="px-3.5 py-2.5 text-lg font-bold text-cocoa"
              >
                +
              </button>
            </div>
            <button
              disabled={product.stock_qty <= 0}
              onClick={() => {
                addItem(product, qty);
                setFeedback({ type: 'success', message: `Added ${qty} × ${product.name} to cart.` });
              }}
              className="btn-accent flex-1 py-3"
            >
              <ShoppingBag className="h-4 w-4" />
              Add to Cart — {formatINR(product.price * qty)}
            </button>
            {user && (
              <button
                onClick={() => api.post('/wishlist/toggle', { product_id: product.id })}
                className="btn-secondary !p-3"
                title="Save to Wishlist"
              >
                <Heart className="h-4 w-4 text-bakery-orange" />
              </button>
            )}
          </div>

          {feedback && (
            <div className="mt-4">
              <Alert type={feedback.type} message={feedback.message} onClose={() => setFeedback(null)} />
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-14 grid gap-8 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <h2 className="text-2xl font-bold text-cocoa">Customer Reviews</h2>
          <div className="mt-4 space-y-4">
            {(product.reviews || []).length === 0 ? (
              <div className="card p-6 text-sm text-bakery-charcoal/70">
                No reviews yet. Be the first to share your thoughts!
              </div>
            ) : (
              product.reviews.map((rev) => (
                <div key={rev.id} className="card p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-cocoa">{rev.customer_name || 'Customer'}</span>
                      {rev.is_verified_purchase && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" /> Verified
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-bakery-charcoal/55">{formatDate(rev.created_at)}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-0.5">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-bakery-gold text-bakery-gold" />
                    ))}
                  </div>
                  {rev.title && <p className="mt-2 text-sm font-bold text-cocoa">{rev.title}</p>}
                  <p className="mt-1 text-sm text-bakery-charcoal/80">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="card p-6">
            <h3 className="text-lg font-bold text-cocoa">Write a Review</h3>
            {!user ? (
              <p className="mt-2 text-sm text-bakery-charcoal/70">
                Please <Link to="/login" className="font-semibold text-bakery-orange underline">sign in</Link> to submit a review.
              </p>
            ) : (
              <form onSubmit={submitReview} className="mt-4 space-y-3.5">
                <div>
                  <label className="label-text">Rating</label>
                  <select
                    value={reviewForm.rating}
                    onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                    className="input-field"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text">Headline</label>
                  <input
                    value={reviewForm.title}
                    onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                    placeholder="Fresh and delicious!"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Comment</label>
                  <textarea
                    rows={3}
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                    placeholder="Share your experience..."
                    className="input-field"
                  />
                </div>
                <button type="submit" className="btn-primary w-full">
                  Post Review
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
