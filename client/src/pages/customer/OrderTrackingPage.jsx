import { useEffect, useState } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin, ShieldCheck, ExternalLink, Truck } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api.js';
import { formatINR, formatDateTime, statusLabel } from '../../utils/format.js';
import { Spinner, Alert, StatusBadge } from '../../components/common/UI.jsx';

const FLOW_STEPS = [
  'pending',
  'confirmed',
  'preparing',
  'ready_for_pickup',
  'assigned',
  'out_for_delivery',
  'delivered',
];

export default function OrderTrackingPage() {
  const { id } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(
    location.state?.justPlaced
      ? { type: 'success', message: 'Order placed successfully! You can track live updates here.' }
      : null
  );

  const loadOrder = () => {
    api
      .get(`/orders/${id}`)
      .then((res) => setOrder(res.data.data))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  const cancelOrder = async () => {
    try {
      await api.post(`/orders/${order.id}/cancel`, { reason: 'Cancelled by customer' });
      setFeedback({ type: 'info', message: 'Order has been cancelled and items restocked.' });
      loadOrder();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  if (loading) return <Spinner label="Loading order details..." />;
  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-cocoa">Order not found</h2>
        <Link to="/orders" className="btn-primary mt-4">Back to My Orders</Link>
      </div>
    );
  }

  const currentIdx = FLOW_STEPS.indexOf(order.status);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-cocoa/70 hover:text-bakery-orange"
          >
            <ArrowLeft className="h-4 w-4" /> All Orders
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-bold text-cocoa sm:text-3xl">
              {order.order_number}
            </h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-xs text-bakery-charcoal/65">
            Placed on {formatDateTime(order.created_at)}
          </p>
        </div>

        <div className="flex gap-2">
          <button onClick={() => window.print()} className="btn-secondary !py-2 !px-4 !text-xs">
            Print Invoice
          </button>
          <button onClick={loadOrder} className="btn-secondary !py-2 !px-4 !text-xs">
            Refresh Status
          </button>
          {['pending', 'confirmed'].includes(order.status) && (
            <button
              onClick={cancelOrder}
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              Cancel Order
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="mt-5">
          <Alert type={feedback.type} message={feedback.message} onClose={() => setFeedback(null)} />
        </div>
      )}

      {/* Progress stepper */}
      {order.status !== 'cancelled' && (
        <div className="card mt-6 overflow-x-auto p-6">
          <div className="flex min-w-[640px] items-center justify-between">
            {FLOW_STEPS.map((step, idx) => {
              const done = idx <= currentIdx;
              return (
                <div key={step} className="flex flex-1 flex-col items-center text-center">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                      done ? 'bg-bakery-orange text-white' : 'bg-cream text-cocoa/45'
                    }`}
                  >
                    {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                  </div>
                  <span
                    className={`mt-2 text-[11px] font-semibold ${
                      done ? 'text-cocoa' : 'text-cocoa/45'
                    }`}
                  >
                    {statusLabel(step)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Left: Items & History */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-6">
            <h2 className="text-lg font-bold text-cocoa">Items Ordered</h2>
            <div className="mt-4 divide-y divide-cocoa/10">
              {order.items?.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="flex items-center gap-3">
                    {item.product_image && (
                      <img
                        src={item.product_image}
                        alt={item.product_name}
                        className="h-12 w-12 rounded-lg object-cover bg-cream"
                      />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-cocoa">{item.product_name}</p>
                      <p className="text-xs text-bakery-charcoal/60">
                        {item.quantity} × {formatINR(item.unit_price)}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-cocoa">{formatINR(item.total_price)}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-1.5 border-t border-cocoa/10 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-bakery-charcoal/70">Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              {order.discount_amount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon ({order.coupon_code})</span>
                  <span>−{formatINR(order.discount_amount)}</span>
                </div>
              )}
              {order.loyalty_discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Loyalty Discount</span>
                  <span>−{formatINR(order.loyalty_discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-bakery-charcoal/70">GST</span>
                <span>{formatINR(order.tax_amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-bakery-charcoal/70">Delivery Fee</span>
                <span>{order.delivery_fee === 0 ? 'FREE' : formatINR(order.delivery_fee)}</span>
              </div>
              <div className="flex justify-between border-t border-cocoa/10 pt-2 text-base font-bold text-cocoa">
                <span>Total ({order.payment_method.toUpperCase()} • {order.payment_status})</span>
                <span>{formatINR(order.total_amount)}</span>
              </div>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="text-lg font-bold text-cocoa">Status Timeline</h2>
            <div className="mt-4 space-y-3">
              {(order.history || []).map((h) => (
                <div key={h.id} className="flex items-start gap-3 text-sm">
                  <div className="mt-1.5 h-2.5 w-2.5 rounded-full bg-bakery-orange shrink-0" />
                  <div>
                    <p className="font-semibold text-cocoa">{h.note}</p>
                    <p className="text-xs text-bakery-charcoal/55">{formatDateTime(h.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: OTP, QR, Address, Delivery Partner */}
        <div className="space-y-6">
          {order.delivery_otp && order.status !== 'delivered' && order.status !== 'cancelled' && (
            <div className="card border-bakery-orange/40 bg-cream p-6 text-center">
              <ShieldCheck className="mx-auto h-7 w-7 text-bakery-orange" />
              <p className="mt-2 text-xs font-bold uppercase tracking-wider text-cocoa">
                Delivery Verification OTP
              </p>
              <p className="mt-2 font-mono text-3xl font-bold tracking-[0.25em] text-cocoa">
                {order.delivery_otp}
              </p>
              <p className="mt-2 text-xs text-bakery-charcoal/70">
                Share this OTP with your delivery partner upon receiving the order.
              </p>
            </div>
          )}

          {order.qr_code_data_url && (
            <div className="card p-5 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-cocoa">Order QR Code</p>
              <img
                src={order.qr_code_data_url}
                alt={`QR for ${order.order_number}`}
                className="mx-auto mt-3 h-40 w-40 rounded-xl border border-cocoa/10"
              />
            </div>
          )}

          {order.delivery_assignment && (
            <div className="card p-5 space-y-2">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-bakery-orange">
                <Truck className="h-4 w-4" /> Delivery Partner
              </p>
              <p className="font-semibold text-cocoa">{order.delivery_assignment.partner_name}</p>
              <p className="text-xs text-bakery-charcoal/70">
                📞 {order.delivery_assignment.partner_phone || 'Available on dispatch'}
              </p>
              {order.delivery_assignment.maps_url && (
                <a
                  href={order.delivery_assignment.maps_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-bakery-orange hover:underline"
                >
                  Open Route in Google Maps <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}

          <div className="card p-5 space-y-1.5">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cocoa">
              <MapPin className="h-4 w-4 text-bakery-orange" /> Delivery Address
            </p>
            <p className="text-sm font-semibold text-cocoa">
              {order.address_snapshot?.recipient_name}
            </p>
            <p className="text-xs text-bakery-charcoal/75">
              {order.address_snapshot?.line1}, {order.address_snapshot?.city},{' '}
              {order.address_snapshot?.state} - {order.address_snapshot?.pincode}
            </p>
            <p className="text-xs text-cocoa/70">📞 {order.address_snapshot?.phone}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
