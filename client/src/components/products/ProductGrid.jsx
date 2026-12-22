import ProductCard from './ProductCard.jsx';
import LoadingSkeleton from '../common/LoadingSkeleton.jsx';
import { EmptyState } from '../common/UI.jsx';
import { Search } from 'lucide-react';

export default function ProductGrid({
  products = [],
  loading = false,
  wishlistIds = [],
  onToggleWishlist,
  emptyTitle = 'No products found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  emptyAction,
}) {
  if (loading) return <LoadingSkeleton count={4} />;
  if (products.length === 0) {
    return (
      <EmptyState
        icon={Search}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          isWishlisted={wishlistIds.includes(product.id)}
          onToggleWishlist={onToggleWishlist}
        />
      ))}
    </div>
  );
}
