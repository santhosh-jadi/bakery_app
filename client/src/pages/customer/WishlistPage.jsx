import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { api } from '../../services/api.js';
import ProductCard from '../../components/products/ProductCard.jsx';
import { Spinner, EmptyState } from '../../components/common/UI.jsx';

export default function WishlistPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api
      .get('/wishlist')
      .then((res) => setItems(res.data.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = async (productId) => {
    await api.post('/wishlist/toggle', { product_id: productId });
    load();
  };

  if (loading) return <Spinner label="Loading wishlist..." />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-cocoa">My Wishlist</h1>
      <div className="mt-7">
        {items.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="No saved favorites yet"
            description="Tap the heart icon on any cake or treat to save it here."
            action={<Link to="/menu" className="btn-accent">Browse Menu</Link>}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} isWishlisted onToggleWishlist={toggle} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
