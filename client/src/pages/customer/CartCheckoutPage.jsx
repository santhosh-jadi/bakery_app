import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2, Tag, MapPin, CreditCard, Banknote, Gift, Store, Clock } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api.js';
import { useCart } from '../../contexts/CartContext.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { formatINR } from '../../utils/format.js';
import { Alert, EmptyState } from '../../components/common/UI.jsx';
import Modal from '../../components/common/Modal.jsx';
import PriceSummary from '../../components/cart/PriceSummary.jsx';

export default function CartCheckoutPage() {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    recipient_name: user?.full_name || '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110001',
  });
  const [showNewAddress, setShowNewAddress] = useState(false);

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [loyaltyToRedeem, setLoyaltyToRedeem] = useState(0);
  const [fulfillmentType, setFulfillmentType] = useState('delivery');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [notes, setNotes] = useState('');
  const [placing, setPlacing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [integrations, setIntegrations] = useState(null);

  useEffect(() => {
    api.get('/integrations/status').then((res) => setIntegrations(res.data.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    api.get('/auth/addresses').then((res) => {
      const list = res.data.data || [];
      setAddresses(list);
      const def = list.find((a) => a.is_default) || list[0];
      if (def) setSelectedAddressId(def.id);
      else setShowNewAddress(true);
    });
  }, [user]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14">
        <EmptyState
          icon={ShoppingBag}
          title="Your bakery basket is empty"
          description="Add freshly baked cakes, pastries, breads, or snacks to get started."
          action={<Link to="/menu" className="btn-accent">Browse Menu</Link>}
        />
      </div>
    );
  }

  const discountAmount = appliedCoupon?.discount_amount || 0;
  const maxLoyalty = Math.min(user?.loyalty_points || 0, Math.floor((subtotal - discountAmount) * 0.5));
  const usedLoyalty = Math.min(Math.max(0, Number(loyaltyToRedeem) || 0), maxLoyalty);
  const taxable = Math.max(0, subtotal - discountAmount - usedLoyalty);
  const taxAmount = Number((taxable * 0.05).toFixed(2));
  const deliveryFee = fulfillmentType === 'pickup' || subtotal >= 499 ? 0 : 40;
  const grandTotal = Number((taxable + taxAmount + deliveryFee).toFixed(2));

  const applyCoupon = async () => {
    setFeedback(null);
    try {
      const res = await api.post('/coupons/validate', { code: couponCode, subtotal });
      setAppliedCoupon(res.data.data);
      setFeedback({
        type: 'success',
        message: `Coupon ${res.data.data.coupon.code} applied! You saved ${formatINR(res.data.data.discount_amount)}.`,
      });
    } catch (err) {
      setAppliedCoupon(null);
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  const handleCheckout = async () => {
    if (!user) return navigate('/login', { state: { from: { pathname: '/cart' } } });
    setFeedback(null);
    setPlacing(true);
    try {
      let payload = {
        fulfillment_type: fulfillmentType,
        payment_method: paymentMethod,
        coupon_code: appliedCoupon?.coupon?.code || '',
        loyalty_points_to_redeem: usedLoyalty,
        notes,
        items: items.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
      };
      if (fulfillmentType === 'delivery') {
        if (showNewAddress || !selectedAddressId) {
          payload.address_snapshot = newAddress;
        } else {
          payload.address_id = selectedAddressId;
        }
      }

      const idempotencyKey = `chk-${user.id}-${Date.now()}`;
      const res = await api.post('/orders', payload, {
        headers: { 'Idempotency-Key': idempotencyKey },
      });
      const { order } = res.data.data;
      clearCart();
      await refreshUser();
      navigate(`/orders/${order.id}`, { state: { justPlaced: true } });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-cocoa">Your Cart & Checkout</h1>

      {feedback && (
        <div className="mt-4">
          <Alert type={feedback.type} message={feedback.message} onClose={() => setFeedback(null)} />
        </div>
      )}

      <div className="mt-7 grid gap-8 lg:grid-cols-3">
        {/* Left: Items & Address */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card divide-y divide-cocoa/10">
            {items.map(({ product, quantity }) => (
              <div key={product.id} className="flex items-center gap-4 p-4 sm:p-5">
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="h-20 w-20 rounded-xl object-cover bg-cream"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/products/${product.slug}`}
                    className="font-display text-base font-bold text-cocoa hover:text-bakery-orange"
                  >
                    {product.name}
                  </Link>
                  <p className="text-xs text-bakery-charcoal/60">{product.weight_label}</p>
                  <p className="mt-1 text-sm font-bold text-cocoa">{formatINR(product.price)}</p>
                </div>
                <div className="flex items-center rounded-xl border border-cocoa/15 bg-cream-soft">
                  <button
                    onClick={() => updateQuantity(product.id, quantity - 1)}
                    className="px-2.5 py-1 text-base font-bold text-cocoa"
                  >
                    −
                  </button>
                  <span className="w-7 text-center text-sm font-semibold">{quantity}</span>
                  <button
                    onClick={() => updateQuantity(product.id, quantity + 1)}
                    className="px-2.5 py-1 text-base font-bold text-cocoa"
                  >
                    +
                  </button>
                </div>
                <div className="hidden w-20 text-right font-bold text-cocoa sm:block">
                  {formatINR(product.price * quantity)}
                </div>
                <button
                  onClick={() => removeItem(product.id)}
                  className="rounded-lg p-2 text-cocoa/50 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Fulfillment: Delivery vs Store Pickup */}
          <div className="card p-6">
            <h2 className="text-lg font-bold text-cocoa">Delivery or Store Pickup</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setFulfillmentType('delivery')}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left ${
                  fulfillmentType === 'delivery'
                    ? 'border-bakery-orange bg-cream'
                    : 'border-cocoa/15 bg-white'
                }`}
              >
                <MapPin className="h-5 w-5 text-bakery-orange" />
                <div>
                  <p className="text-sm font-bold text-cocoa">Home Delivery</p>
                  <p className="text-xs text-bakery-charcoal/65">Est. 35–45 mins</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setFulfillmentType('pickup')}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left ${
                  fulfillmentType === 'pickup'
                    ? 'border-bakery-orange bg-cream'
                    : 'border-cocoa/15 bg-white'
                }`}
              >
                <Store className="h-5 w-5 text-emerald-700" />
                <div>
                  <p className="text-sm font-bold text-cocoa">Store Pickup (Free)</p>
                  <p className="text-xs text-bakery-charcoal/65">Ready in ~20 mins</p>
                </div>
              </button>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-cocoa/75">
              <Clock className="h-3.5 w-3.5 text-bakery-orange" />
              {fulfillmentType === 'pickup'
                ? 'Pickup at Shop 14, Main Market, Shivam Bakery Road, New Delhi.'
                : 'Prices and delivery fee are recalculated securely on our server before creating your order.'}
            </p>
          </div>

          {/* Delivery Address */}
          {fulfillmentType === 'delivery' && (
          <div className="card p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-bold text-cocoa">
                <MapPin className="h-5 w-5 text-bakery-orange" /> Delivery Address
              </h2>
              {user && addresses.length > 0 && (
                <button
                  onClick={() => setShowNewAddress((v) => !v)}
                  className="text-xs font-semibold text-bakery-orange hover:underline"
                >
                  {showNewAddress ? 'Use saved address' : '+ New address'}
                </button>
              )}
            </div>

            {!user ? (
              <p className="mt-3 text-sm text-bakery-charcoal/70">
                Please <Link to="/login" className="font-semibold text-bakery-orange underline">sign in</Link> to select or save your delivery address.
              </p>
            ) : !showNewAddress && addresses.length > 0 ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {addresses.map((addr) => (
                  <button
                    type="button"
                    key={addr.id}
                    onClick={() => setSelectedAddressId(addr.id)}
                    className={`rounded-xl border p-4 text-left transition ${
                      selectedAddressId === addr.id
                        ? 'border-bakery-orange bg-cream'
                        : 'border-cocoa/15 bg-white hover:border-cocoa/35'
                    }`}
                  >
                    <p className="text-xs font-bold uppercase text-bakery-orange">{addr.label}</p>
                    <p className="mt-1 text-sm font-semibold text-cocoa">{addr.recipient_name}</p>
                    <p className="mt-0.5 text-xs text-bakery-charcoal/70">
                      {addr.line1}, {addr.city}, {addr.state} - {addr.pincode}
                    </p>
                    <p className="mt-1 text-xs text-cocoa/70">📞 {addr.phone}</p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <input
                  placeholder="Recipient Name"
                  value={newAddress.recipient_name}
                  onChange={(e) => setNewAddress({ ...newAddress, recipient_name: e.target.value })}
                  className="input-field"
                />
                <input
                  placeholder="Phone (10 digits)"
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                  className="input-field"
                />
                <input
                  placeholder="Flat / House / Street"
                  value={newAddress.line1}
                  onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
                  className="input-field sm:col-span-2"
                />
                <input
                  placeholder="City"
                  value={newAddress.city}
                  onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                  className="input-field"
                />
                <input
                  placeholder="State"
                  value={newAddress.state}
                  onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                  className="input-field"
                />
                <input
                  placeholder="6-digit Pincode"
                  value={newAddress.pincode}
                  onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                  className="input-field"
                />
              </div>
            )}

            <div className="mt-4">
              <label className="label-text">Delivery Instructions (Optional)</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Ring bell twice, include birthday knife & candles"
                className="input-field"
              />
            </div>
          </div>
          )}

          {/* Payment Method */}
          <div className="card p-6">
            <h2 className="text-lg font-bold text-cocoa">Payment Method</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left ${
                  paymentMethod === 'cod'
                    ? 'border-bakery-orange bg-cream'
                    : 'border-cocoa/15 bg-white'
                }`}
              >
                <Banknote className="h-5 w-5 text-emerald-700" />
                <div>
                  <p className="text-sm font-bold text-cocoa">Cash on Delivery</p>
                  <p className="text-xs text-bakery-charcoal/65">Pay when your order arrives</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('online')}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left ${
                  paymentMethod === 'online'
                    ? 'border-bakery-orange bg-cream'
                    : 'border-cocoa/15 bg-white'
                }`}
              >
                <CreditCard className="h-5 w-5 text-bakery-orange" />
                <div>
                  <p className="text-sm font-bold text-cocoa">Online Payment (Razorpay)</p>
                  <p className="text-xs text-bakery-charcoal/65">
                    {integrations?.razorpay?.configured
                      ? 'UPI, Cards & NetBanking'
                      : 'Not yet activated — stored as pending'}
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Summary */}
        <div>
          <div className="card sticky top-24 p-6 space-y-5">
            <h2 className="text-lg font-bold text-cocoa">Order Summary</h2>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-cocoa/45" />
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Coupon (SHIVAM10)"
                  className="input-field !pl-9 uppercase"
                />
              </div>
              <button type="button" onClick={applyCoupon} className="btn-secondary !px-4">
                Apply
              </button>
            </div>

            {user && maxLoyalty > 0 && (
              <div className="rounded-xl bg-cream p-3.5">
                <div className="flex items-center justify-between text-xs font-semibold text-cocoa">
                  <span className="inline-flex items-center gap-1.5">
                    <Gift className="h-3.5 w-3.5 text-bakery-orange" />
                    Redeem Loyalty Points
                  </span>
                  <span>Avail: {user.loyalty_points}</span>
                </div>
                <input
                  type="number"
                  min={0}
                  max={maxLoyalty}
                  value={loyaltyToRedeem}
                  onChange={(e) => setLoyaltyToRedeem(e.target.value)}
                  className="input-field mt-2 !py-1.5"
                />
              </div>
            )}

            <div className="border-t border-cocoa/10 pt-4">
              <PriceSummary
                subtotal={subtotal}
                discount={discountAmount}
                loyaltyDiscount={usedLoyalty}
                tax={taxAmount}
                deliveryFee={deliveryFee}
                total={grandTotal}
              />
            </div>

            <button
              type="button"
              disabled={placing}
              onClick={() => {
                if (!user) return navigate('/login', { state: { from: { pathname: '/cart' } } });
                if (fulfillmentType === 'delivery' && (showNewAddress || !selectedAddressId)) {
                  if (!/^[0-9]{10,15}$/.test(newAddress.phone.replace(/\D/g, ''))) {
                    return setFeedback({ type: 'error', message: 'Please enter a valid 10-digit phone number.' });
                  }
                  if (!/^[0-9]{6}$/.test(newAddress.pincode.trim())) {
                    return setFeedback({ type: 'error', message: 'Please enter a valid 6-digit pincode.' });
                  }
                  if (newAddress.line1.trim().length < 5) {
                    return setFeedback({ type: 'error', message: 'Please enter your complete street address.' });
                  }
                }
                setConfirmOpen(true);
              }}
              className="btn-accent w-full py-3"
            >
              {placing ? 'Placing Order...' : `Review & Place Order • ${formatINR(grandTotal)}`}
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm Secure Order Summary"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-xs text-bakery-charcoal/75">
            Final prices, discounts, tax, and delivery fee will be verified authoritatively on our server.
          </p>
          <div className="rounded-xl bg-cream p-3.5 text-xs space-y-1">
            <p className="font-bold text-cocoa">
              {fulfillmentType === 'pickup' ? 'Store Pickup (Free)' : 'Home Delivery'}
            </p>
            <p className="text-bakery-charcoal/75">
              Payment: <strong className="uppercase">{paymentMethod}</strong>
            </p>
            <p className="text-bakery-charcoal/75">
              Items: <strong>{items.reduce((s, i) => s + i.quantity, 0)}</strong>
            </p>
          </div>
          <PriceSummary
            subtotal={subtotal}
            discount={discountAmount}
            loyaltyDiscount={usedLoyalty}
            tax={taxAmount}
            deliveryFee={deliveryFee}
            total={grandTotal}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setConfirmOpen(false)} className="btn-secondary !py-2">
              Edit Order
            </button>
            <button
              type="button"
              disabled={placing}
              onClick={() => {
                setConfirmOpen(false);
                handleCheckout();
              }}
              className="btn-accent !py-2"
            >
              {placing ? 'Submitting...' : 'Confirm & Place Order'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
