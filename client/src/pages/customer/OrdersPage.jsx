import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight } from 'lucide-react';
import { api } from '../../services/api.js';
import { formatINR, formatDateTime } from '../../utils/format.js';
import { Spinner, EmptyState, StatusBadge } from '../../components/common/UI.jsx';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders/my')
      .then((res) => setOrders(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading your orders..." />;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-cocoa">My Orders</h1>
      <p className="mt-1 text-sm text-bakery-charcoal/70">
        Track active deliveries, view QR codes & OTPs, or revisit past orders.
      </p>

      <div className="mt-7 space-y-4">
        {orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No orders placed yet"
            description="Once you place an order, you can track every step right here."
            action={<Link to="/menu" className="btn-accent">Explore Menu</Link>}
          />
        ) : (
          orders.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="card flex flex-wrap items-center justify-between gap-4 p-5 transition hover:border-bakery-orange/50 hover:shadow-card"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-sm font-bold text-cocoa">
                    {order.order_number}
                  </span>
                  <StatusBadge status={order.status} />
                </div>
                <p className="mt-1 text-xs text-bakery-charcoal/65">
                  {formatDateTime(order.created_at)} • {order.items?.length || 0} item(s) •{' '}
                  {order.payment_method.toUpperCase()} ({order.payment_status})
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-lg font-bold text-cocoa">{formatINR(order.total_amount)}</span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-bakery-orange">
                  Track <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
