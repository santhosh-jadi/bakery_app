import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import ProductCard from '../components/products/ProductCard.jsx';
import { AuthProvider } from '../contexts/AuthContext.jsx';
import { CartProvider } from '../contexts/CartContext.jsx';

const sampleProduct = {
  id: 'prod-1',
  name: 'Belgian Chocolate Truffle Cake',
  slug: 'belgian-chocolate-truffle-cake',
  short_description: 'Rich dark chocolate ganache cake.',
  price: 749,
  compare_at_price: 899,
  stock_qty: 10,
  weight_label: '500g',
  is_eggless: true,
  is_featured: true,
  rating_avg: 4.9,
  image_url: 'https://example.com/cake.jpg',
};

describe('ProductCard', () => {
  it('renders product details and handles Add to Cart click', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <ProductCard product={sampleProduct} />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByText('Belgian Chocolate Truffle Cake')).toBeInTheDocument();
    expect(screen.getByText('Eggless')).toBeInTheDocument();
    expect(screen.getByText('₹749')).toBeInTheDocument();

    const addBtn = screen.getByRole('button', { name: /add/i });
    fireEvent.click(addBtn);
    expect(screen.getByRole('button', { name: /added/i })).toBeInTheDocument();
  });
});
