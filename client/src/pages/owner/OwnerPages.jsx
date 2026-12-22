import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  IndianRupee,
  ShoppingBag,
  AlertTriangle,
  CakeSlice,
  Plus,
  Trash2,
  Truck,
  Download,
  QrCode,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api.js';
import { formatINR, formatDate, formatDateTime, statusLabel } from '../../utils/format.js';
import { Spinner, StatCard, StatusBadge, Alert } from '../../components/common/UI.jsx';
import ConfirmationDialog from '../../components/common/ConfirmationDialog.jsx';

export function OwnerOverview() {
  const [data, setData] = useState(null);
  const [menuQr, setMenuQr] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/owner/dashboard'), api.get('/menu-qr')])
      .then(([dashRes, qrRes]) => {
        setData(dashRes.data.data);
        setMenuQr(qrRes.data.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const exportCsv = async () => {
    const res = await api.get('/owner/reports/orders.csv', { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shivam-bakery-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <Spinner label="Loading owner analytics..." />;
  const m = data?.metrics || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-bakery-charcoal/70">
          Real-time bakery sales, inventory, and integration status.
        </p>
        <button type="button" onClick={exportCsv} className="btn-secondary !py-2 !px-4 !text-xs">
          <Download className="h-3.5 w-3.5" /> Export Orders CSV
        </button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Revenue"
          value={formatINR(m.total_revenue)}
          subtext={`Delivered: ${formatINR(m.completed_revenue)}`}
          icon={IndianRupee}
          tone="orange"
        />
        <StatCard
          label="Active Orders"
          value={m.active_orders ?? 0}
          subtext={`${m.total_orders ?? 0} total orders`}
          icon={ShoppingBag}
          tone="cocoa"
        />
        <StatCard
          label="Low Stock Alerts"
          value={m.low_stock_count ?? 0}
          subtext={`Out of ${m.total_products ?? 0} SKUs`}
          icon={AlertTriangle}
          tone="gold"
        />
        <StatCard
          label="Pending Cake Requests"
          value={m.pending_cake_bookings ?? 0}
          subtext={`${m.customers_count ?? 0} registered customers`}
          icon={CakeSlice}
          tone="green"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <h2 className="text-base font-bold text-cocoa">7-Day Sales Revenue (Live DB)</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={m.daily_sales || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eadcc7" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#4B291C' }} />
                <YAxis tick={{ fontSize: 12, fill: '#4B291C' }} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Bar dataKey="revenue" fill="#E98A32" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-base font-bold text-cocoa">Low Stock Items</h2>
          <div className="mt-4 space-y-3">
            {(m.low_stock_products || []).length === 0 ? (
              <p className="text-sm text-bakery-charcoal/65">All bakery items are well stocked.</p>
            ) : (
              m.low_stock_products.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm"
                >
                  <span className="font-semibold text-cocoa truncate">{p.name}</span>
                  <span className="ml-2 shrink-0 font-bold text-amber-800">{p.stock_qty} left</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Integration Status */}
      <div className="card p-6">
        <h2 className="text-base font-bold text-cocoa">Connected Services Status</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(data?.integrations || {}).map(([key, info]) => (
            <div key={key} className="rounded-xl border border-cocoa/10 bg-cream-soft p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-cocoa">{info.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    info.configured
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {info.configured ? 'Configured' : 'Not Activated'}
                </span>
              </div>
              {!info.configured && info.setupHint && (
                <p className="mt-1.5 text-xs text-bakery-charcoal/65">{info.setupHint}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Permanent Menu QR */}
      {menuQr && (
        <div className="card flex flex-wrap items-center justify-between gap-6 p-6">
          <div className="flex items-center gap-4">
            <img
              src={menuQr.qr_data_url}
              alt="SHIVAM BAKERY Menu QR"
              className="h-24 w-24 rounded-xl border border-cocoa/10"
            />
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-cocoa">
                <QrCode className="h-4 w-4 text-bakery-orange" /> Permanent Menu QR Code
              </h2>
              <p className="mt-1 text-xs text-bakery-charcoal/70">
                Display at your bakery counter. Scans open: <span className="font-mono">{menuQr.menu_url}</span>
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <a
              href={menuQr.qr_data_url}
              download="shivam-bakery-menu-qr.png"
              className="btn-secondary !py-2 !px-4 !text-xs"
            >
              <Download className="h-3.5 w-3.5" /> Download QR
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-primary !py-2 !px-4 !text-xs"
            >
              Print QR
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function OwnerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [selectedPartner, setSelectedPartner] = useState({});

  const load = () => {
    Promise.all([api.get('/orders'), api.get('/delivery/partners')])
      .then(([oRes, pRes]) => {
        setOrders(oRes.data.data || []);
        setPartners(pRes.data.data || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (orderId, status) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      setFeedback({ type: 'success', message: `Order updated to ${statusLabel(status)}.` });
      load();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  const assignPartner = async (orderId) => {
    const partner_id = selectedPartner[orderId] || partners[0]?.user_id;
    if (!partner_id) return;
    try {
      await api.post('/delivery/assignments', { order_id: orderId, partner_id });
      setFeedback({ type: 'success', message: 'Delivery partner assigned!' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  if (loading) return <Spinner label="Loading orders..." />;

  return (
    <div className="space-y-5">
      {feedback && <Alert type={feedback.type} message={feedback.message} onClose={() => setFeedback(null)} />}
      {orders.length === 0 ? (
        <div className="card p-10 text-center text-sm text-bakery-charcoal/70">
          No orders yet. Place an order from the storefront to see live processing here.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-cocoa">{order.order_number}</span>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="mt-1 text-xs text-bakery-charcoal/65">
                    {order.customer_name} • {order.customer_phone} • {formatDateTime(order.created_at)}
                  </p>
                  <p className="mt-1 text-xs text-cocoa/80">
                    {order.items?.map((i) => `${i.quantity}× ${i.product_name}`).join(', ')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-cocoa">{formatINR(order.total_amount)}</p>
                  <p className="text-[11px] font-semibold uppercase text-bakery-charcoal/60">
                    {order.payment_method} • {order.payment_status}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cocoa/10 pt-3">
                <div className="flex flex-wrap gap-2">
                  {order.status === 'pending' && (
                    <button onClick={() => updateStatus(order.id, 'confirmed')} className="btn-primary !py-1.5 !px-3 !text-xs">
                      Accept Order
                    </button>
                  )}
                  {order.status === 'confirmed' && (
                    <button onClick={() => updateStatus(order.id, 'preparing')} className="btn-accent !py-1.5 !px-3 !text-xs">
                      Start Preparing
                    </button>
                  )}
                  {order.status === 'preparing' && (
                    <button onClick={() => updateStatus(order.id, 'ready_for_pickup')} className="btn-primary !py-1.5 !px-3 !text-xs">
                      Mark Ready for Pickup
                    </button>
                  )}
                </div>

                {!['delivered', 'cancelled'].includes(order.status) && (
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedPartner[order.id] || partners[0]?.user_id || ''}
                      onChange={(e) =>
                        setSelectedPartner({ ...selectedPartner, [order.id]: e.target.value })
                      }
                      className="rounded-xl border border-cocoa/20 bg-cream-soft px-3 py-1.5 text-xs font-semibold text-cocoa"
                    >
                      {partners.map((p) => (
                        <option key={p.user_id} value={p.user_id}>
                          {p.full_name} {p.is_available ? '(Online)' : '(Busy)'}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => assignPartner(order.id)}
                      className="btn-secondary !py-1.5 !px-3 !text-xs"
                    >
                      <Truck className="h-3.5 w-3.5" /> Assign
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function OwnerProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [form, setForm] = useState({
    category_id: '',
    name: '',
    short_description: '',
    price: 199,
    stock_qty: 20,
    weight_label: '1 piece',
    is_eggless: true,
    is_featured: false,
  });

  const load = () => {
    Promise.all([
      api.get('/catalog/products?includeUnavailable=true'),
      api.get('/catalog/categories'),
    ])
      .then(([pRes, cRes]) => {
        setProducts(pRes.data.data || []);
        const cats = cRes.data.data || [];
        setCategories(cats);
        if (!form.category_id && cats[0]) {
          setForm((prev) => ({ ...prev, category_id: cats[0].id }));
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const createProduct = async (e) => {
    e.preventDefault();
    try {
      await api.post('/catalog/products', form);
      setShowForm(false);
      setForm({ ...form, name: '', short_description: '' });
      setFeedback({ type: 'success', message: 'Product added to menu.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  const deleteProduct = async (id) => {
    await api.delete(`/catalog/products/${id}`);
    setFeedback({ type: 'info', message: 'Product removed.' });
    load();
  };

  if (loading) return <Spinner label="Loading catalog..." />;

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.category_name || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-cocoa">Products ({filtered.length})</h2>
        <div className="flex items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="input-field !w-52 !py-1.5 text-xs"
          />
          <button onClick={() => setShowForm((v) => !v)} className="btn-accent !py-2 !px-4 !text-xs">
            <Plus className="h-4 w-4" /> Add Product
          </button>
        </div>
      </div>

      {feedback && <Alert type={feedback.type} message={feedback.message} onClose={() => setFeedback(null)} />}

      {showForm && (
        <form onSubmit={createProduct} className="card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <input
            required
            placeholder="Product Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="input-field"
          />
          <select
            value={form.category_id}
            onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            className="input-field"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input
            type="number"
            required
            placeholder="Price (INR)"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
            className="input-field"
          />
          <input
            type="number"
            required
            placeholder="Stock Qty"
            value={form.stock_qty}
            onChange={(e) => setForm({ ...form, stock_qty: Number(e.target.value) })}
            className="input-field"
          />
          <input
            placeholder="Weight Label (e.g. 500g)"
            value={form.weight_label}
            onChange={(e) => setForm({ ...form, weight_label: e.target.value })}
            className="input-field"
          />
          <input
            placeholder="Short Description"
            value={form.short_description}
            onChange={(e) => setForm({ ...form, short_description: e.target.value })}
            className="input-field"
          />
          <div className="flex items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-cocoa">
              <input
                type="checkbox"
                checked={form.is_eggless}
                onChange={(e) => setForm({ ...form, is_eggless: e.target.checked })}
              />
              Eggless
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-cocoa">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
              />
              Featured
            </label>
          </div>
          <button type="submit" className="btn-primary sm:col-span-2 lg:col-span-1">
            Save Product
          </button>
        </form>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-cocoa/10 bg-cream text-xs uppercase text-cocoa/75">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cocoa/10">
            {filtered.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-semibold text-cocoa">{p.name}</td>
                <td className="px-4 py-3 text-bakery-charcoal/70">{p.category_name}</td>
                <td className="px-4 py-3 font-semibold text-cocoa">{formatINR(p.price)}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      p.stock_qty <= p.low_stock_threshold
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {p.stock_qty}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => setDeleteTarget(p)}
                    className="rounded-lg p-1.5 text-cocoa/50 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteProduct(deleteTarget.id)}
        title="Delete product?"
        description={`Remove "${deleteTarget?.name}" from your active bakery menu?`}
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}

export function OwnerInventoryPage() {
  const [data, setData] = useState({ products: [], logs: [] });
  const [feedback, setFeedback] = useState(null);

  const load = () => {
    api.get('/owner/inventory').then((res) => setData(res.data.data));
  };
  useEffect(() => {
    load();
  }, []);

  const adjust = async (product_id, change_qty) => {
    try {
      await api.post('/owner/inventory/adjust', {
        product_id,
        change_qty,
        reason: change_qty > 0 ? 'Fresh batch baked' : 'Manual wastage adjustment',
      });
      setFeedback({ type: 'success', message: 'Stock updated.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  return (
    <div className="space-y-6">
      {feedback && <Alert type={feedback.type} message={feedback.message} onClose={() => setFeedback(null)} />}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-cocoa/10 bg-cream text-xs uppercase text-cocoa/75">
            <tr>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Current Stock</th>
              <th className="px-4 py-3">Threshold</th>
              <th className="px-4 py-3 text-right">Quick Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cocoa/10">
            {data.products.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-semibold text-cocoa">{p.name}</td>
                <td className="px-4 py-3 font-bold text-cocoa">{p.stock_qty}</td>
                <td className="px-4 py-3 text-bakery-charcoal/65">{p.low_stock_threshold}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button onClick={() => adjust(p.id, 10)} className="btn-secondary !py-1 !px-2.5 !text-xs">
                    +10 Batch
                  </button>
                  <button onClick={() => adjust(p.id, -1)} className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                    −1
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card p-5">
        <h3 className="text-base font-bold text-cocoa">Recent Inventory Logs</h3>
        <div className="mt-3 divide-y divide-cocoa/10 text-sm">
          {data.logs.slice(0, 15).map((log) => (
            <div key={log.id} className="flex items-center justify-between py-2.5">
              <div>
                <p className="font-semibold text-cocoa">{log.product_name}</p>
                <p className="text-xs text-bakery-charcoal/60">{log.reason} • {formatDateTime(log.created_at)}</p>
              </div>
              <span className={`font-bold ${log.change_qty > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                {log.change_qty > 0 ? `+${log.change_qty}` : log.change_qty} ({log.new_qty})
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function OwnerCakeBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const load = () => api.get('/custom-cakes').then((res) => setBookings(res.data.data || []));
  useEffect(() => {
    load();
  }, []);

  const update = async (id, status) => {
    await api.patch(`/custom-cakes/${id}`, { status });
    load();
  };

  return (
    <div className="space-y-4">
      {bookings.length === 0 ? (
        <div className="card p-10 text-center text-sm text-bakery-charcoal/70">
          No custom cake bookings received yet.
        </div>
      ) : (
        bookings.map((b) => (
          <div key={b.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-bakery-orange">{b.booking_number}</span>
                <StatusBadge status={b.status} />
              </div>
              <p className="mt-1 font-bold text-cocoa">{b.flavor} ({b.weight_kg} kg, {b.tiers} tier)</p>
              <p className="text-xs text-bakery-charcoal/70">
                {b.customer_name} • Due: {formatDate(b.delivery_date)} ({b.delivery_slot})
              </p>
              {b.message_on_cake && <p className="text-xs text-cocoa mt-1">Message: “{b.message_on_cake}”</p>}
            </div>
            <div className="flex items-center gap-2">
              <span className="mr-2 font-bold text-cocoa">{formatINR(b.estimated_price)}</span>
              {['confirmed', 'in_preparation', 'ready', 'delivered'].map((st) => (
                <button
                  key={st}
                  onClick={() => update(b.id, st)}
                  className="btn-secondary !py-1 !px-2.5 !text-[11px]"
                >
                  {statusLabel(st)}
                </button>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export function OwnerCouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({
    code: '',
    title: '',
    discount_type: 'percent',
    discount_value: 10,
    min_order_amount: 399,
  });
  const [feedback, setFeedback] = useState(null);

  const load = () => api.get('/coupons').then((res) => setCoupons(res.data.data || []));
  useEffect(() => {
    load();
  }, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post('/coupons', form);
      setForm({ code: '', title: '', discount_type: 'percent', discount_value: 10, min_order_amount: 399 });
      setFeedback({ type: 'success', message: 'Coupon created!' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  return (
    <div className="space-y-6">
      {feedback && <Alert type={feedback.type} message={feedback.message} onClose={() => setFeedback(null)} />}
      <form onSubmit={create} className="card grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-5">
        <input required placeholder="Code (e.g. CAKE20)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="input-field uppercase" />
        <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field" />
        <select value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })} className="input-field">
          <option value="percent">Percent (%)</option>
          <option value="fixed">Fixed (₹)</option>
        </select>
        <input type="number" required placeholder="Value" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: Number(e.target.value) })} className="input-field" />
        <button type="submit" className="btn-accent">Create Coupon</button>
      </form>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {coupons.map((c) => (
          <div key={c.id} className="card p-5 space-y-1.5">
            <span className="font-mono text-sm font-bold text-bakery-orange">{c.code}</span>
            <p className="font-bold text-cocoa">{c.title}</p>
            <p className="text-xs text-bakery-charcoal/70">
              {c.discount_type === 'percent' ? `${c.discount_value}% off` : `₹${c.discount_value} off`} • Min ₹{c.min_order_amount} • Used {c.used_count}×
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function OwnerSettingsPage() {
  const [settings, setSettings] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    api.get('/settings/public').then((res) => setSettings(res.data.data));
  }, []);

  if (!settings) return <Spinner label="Loading settings..." />;

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.patch('/owner/settings', settings);
      setFeedback({ type: 'success', message: 'Business settings saved.' });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  return (
    <form onSubmit={save} className="card max-w-3xl p-6 space-y-4">
      <h2 className="text-lg font-bold text-cocoa">Store Profile & Pricing Rules</h2>
      {feedback && <Alert type={feedback.type} message={feedback.message} onClose={() => setFeedback(null)} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label-text">Store Name</label>
          <input
            value={settings.store_profile.name}
            onChange={(e) =>
              setSettings({
                ...settings,
                store_profile: { ...settings.store_profile, name: e.target.value },
              })
            }
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">Phone</label>
          <input
            value={settings.store_profile.phone}
            onChange={(e) =>
              setSettings({
                ...settings,
                store_profile: { ...settings.store_profile, phone: e.target.value },
              })
            }
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">Delivery Fee (₹)</label>
          <input
            type="number"
            value={settings.pricing_rules.delivery_fee}
            onChange={(e) =>
              setSettings({
                ...settings,
                pricing_rules: { ...settings.pricing_rules, delivery_fee: Number(e.target.value) },
              })
            }
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">Free Delivery Threshold (₹)</label>
          <input
            type="number"
            value={settings.pricing_rules.free_delivery_threshold}
            onChange={(e) =>
              setSettings({
                ...settings,
                pricing_rules: {
                  ...settings.pricing_rules,
                  free_delivery_threshold: Number(e.target.value),
                },
              })
            }
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">Opening Time</label>
          <input
            type="time"
            value={settings.store_profile.open_time || '07:00'}
            onChange={(e) =>
              setSettings({
                ...settings,
                store_profile: { ...settings.store_profile, open_time: e.target.value },
              })
            }
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">Closing Time</label>
          <input
            type="time"
            value={settings.store_profile.close_time || '22:30'}
            onChange={(e) =>
              setSettings({
                ...settings,
                store_profile: { ...settings.store_profile, close_time: e.target.value },
              })
            }
            className="input-field"
          />
        </div>
      </div>
      <button type="submit" className="btn-primary">Save Settings</button>
    </form>
  );
}
