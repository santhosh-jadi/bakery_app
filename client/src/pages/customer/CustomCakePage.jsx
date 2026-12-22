import { useEffect, useState } from 'react';
import { CakeSlice, Calendar, CheckCircle2 } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { formatINR, formatDate } from '../../utils/format.js';
import { Alert, StatusBadge } from '../../components/common/UI.jsx';

export default function CustomCakePage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [form, setForm] = useState({
    cake_type: 'Birthday Cake',
    flavor: 'Belgian Chocolate Truffle',
    weight_kg: 1,
    tiers: 1,
    is_eggless: true,
    shape: 'Round',
    frosting: 'Dark Chocolate Ganache',
    filling: 'Hazelnut Crunch',
    fulfillment_type: 'delivery',
    message_on_cake: '',
    design_notes: '',
    reference_image_url: '',
    delivery_date: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    delivery_slot: 'Evening (4 PM – 7 PM)',
  });

  const loadBookings = () => {
    if (!user) return;
    api.get('/custom-cakes/my').then((res) => setBookings(res.data.data || [])).catch(() => {});
  };

  useEffect(() => {
    loadBookings();
  }, [user]);

  const estimate = Math.round(Number(form.weight_kg) * 950 + (Number(form.tiers) - 1) * 450);

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFeedback({ type: 'error', message: 'Please select a JPEG, PNG, or WebP image.' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', message: 'Reference image must be 5 MB or smaller.' });
      return;
    }
    setSelectedFileName(file.name);
    if (!user) return;
    setUploadingImage(true);
    try {
      const res = await api.post('/auth/signed-upload-url', {
        bucket: 'cake-references',
        filename: file.name,
        contentType: file.type,
        fileSize: file.size,
      });
      const { signed_url, path } = res.data.data;
      await fetch(signed_url, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });
      setForm((prev) => ({ ...prev, reference_image_url: path }));
      setFeedback({ type: 'success', message: `Reference image "${file.name}" uploaded securely.` });
    } catch (err) {
      setFeedback({
        type: 'info',
        message:
          getErrorMessage(err) ||
          'Supabase Storage is not activated yet; you can still submit your booking or paste an image URL.',
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await api.post('/custom-cakes', form);
      setFeedback({
        type: 'success',
        message: 'Custom cake request submitted! Our baker will confirm the quote shortly.',
      });
      setForm({ ...form, message_on_cake: '', design_notes: '' });
      loadBookings();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cocoa text-bakery-gold">
          <CakeSlice className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-cocoa">Book a Custom Cake</h1>
          <p className="text-sm text-bakery-charcoal/70">
            Birthdays, anniversaries, weddings — handcrafted to your exact vision.
          </p>
        </div>
      </div>

      {feedback && (
        <div className="mt-5">
          <Alert type={feedback.type} message={feedback.message} onClose={() => setFeedback(null)} />
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <form onSubmit={handleSubmit} className="card p-6 space-y-4 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Cake Type</label>
              <select
                value={form.cake_type}
                onChange={(e) => setForm({ ...form, cake_type: e.target.value })}
                className="input-field"
              >
                <option>Birthday Cake</option>
                <option>Anniversary Cake</option>
                <option>Wedding Cake</option>
                <option>Theme Cake</option>
                <option>Photo Cake</option>
                <option>Designer Cake</option>
              </select>
            </div>
            <div>
              <label className="label-text">Fulfillment</label>
              <select
                value={form.fulfillment_type}
                onChange={(e) => setForm({ ...form, fulfillment_type: e.target.value })}
                className="input-field"
              >
                <option value="delivery">Home Delivery</option>
                <option value="pickup">Store Pickup</option>
              </select>
            </div>
            <div>
              <label className="label-text">Flavor</label>
              <select
                value={form.flavor}
                onChange={(e) => setForm({ ...form, flavor: e.target.value })}
                className="input-field"
              >
                <option>Belgian Chocolate Truffle</option>
                <option>Red Velvet Cream Cheese</option>
                <option>Rasmalai Pistachio</option>
                <option>Butterscotch Praline</option>
                <option>Fresh Mango & Cream</option>
                <option>Vanilla Berry Compote</option>
              </select>
            </div>
            <div>
              <label className="label-text">Shape</label>
              <select
                value={form.shape}
                onChange={(e) => setForm({ ...form, shape: e.target.value })}
                className="input-field"
              >
                <option>Round</option>
                <option>Square</option>
                <option>Heart</option>
                <option>Tall Cylinder</option>
              </select>
            </div>
            <div>
              <label className="label-text">Weight (kg)</label>
              <select
                value={form.weight_kg}
                onChange={(e) => setForm({ ...form, weight_kg: Number(e.target.value) })}
                className="input-field"
              >
                {[0.5, 1, 1.5, 2, 3, 4, 5].map((w) => (
                  <option key={w} value={w}>{w} kg</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Tiers</label>
              <select
                value={form.tiers}
                onChange={(e) => setForm({ ...form, tiers: Number(e.target.value) })}
                className="input-field"
              >
                {[1, 2, 3, 4].map((t) => (
                  <option key={t} value={t}>{t} Tier{t > 1 ? 's' : ''}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Frosting</label>
              <input
                value={form.frosting}
                onChange={(e) => setForm({ ...form, frosting: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Filling</label>
              <input
                value={form.filling}
                onChange={(e) => setForm({ ...form, filling: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Delivery Date</label>
              <input
                type="date"
                required
                value={form.delivery_date}
                onChange={(e) => setForm({ ...form, delivery_date: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Delivery Slot</label>
              <select
                value={form.delivery_slot}
                onChange={(e) => setForm({ ...form, delivery_slot: e.target.value })}
                className="input-field"
              >
                <option>Morning (9 AM – 12 PM)</option>
                <option>Afternoon (12 PM – 4 PM)</option>
                <option>Evening (4 PM – 7 PM)</option>
                <option>Night (7 PM – 10 PM)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label-text">Message on Cake</label>
            <input
              value={form.message_on_cake}
              onChange={(e) => setForm({ ...form, message_on_cake: e.target.value })}
              placeholder="Happy Birthday Aarav!"
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Design Notes & Theme</label>
            <textarea
              rows={3}
              value={form.design_notes}
              onChange={(e) => setForm({ ...form, design_notes: e.target.value })}
              placeholder="Describe colors, floral toppers, theme, or dietary requests..."
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Reference Cake Image (JPEG/PNG/WebP, max 5 MB)</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageSelect}
              disabled={uploadingImage}
              className="input-field !py-2 text-xs"
            />
            {selectedFileName && (
              <p className="mt-1 text-xs font-medium text-cocoa">
                Selected: {selectedFileName} {uploadingImage ? '(uploading...)' : ''}
              </p>
            )}
            <input
              type="url"
              value={form.reference_image_url}
              onChange={(e) => setForm({ ...form, reference_image_url: e.target.value })}
              placeholder="Or paste an image URL (optional)"
              className="input-field mt-2"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-cocoa">
            <input
              type="checkbox"
              checked={form.is_eggless}
              onChange={(e) => setForm({ ...form, is_eggless: e.target.checked })}
              className="h-4 w-4 rounded border-cocoa/30 text-emerald-600"
            />
            Make it 100% Eggless
          </label>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-cocoa/10 pt-4">
            <div>
              <p className="text-xs font-semibold uppercase text-bakery-charcoal/60">
                Estimated Price
              </p>
              <p className="text-2xl font-bold text-cocoa">{formatINR(estimate)}</p>
            </div>
            <button type="submit" disabled={!user || submitting} className="btn-accent !px-6 !py-3">
              <CheckCircle2 className="h-4 w-4" />
              {user ? (submitting ? 'Submitting...' : 'Submit Booking Request') : 'Sign in to Book'}
            </button>
          </div>
        </form>

        <div className="space-y-4">
          <h2 className="text-lg font-bold text-cocoa">Your Cake Bookings</h2>
          {bookings.length === 0 ? (
            <div className="card p-5 text-sm text-bakery-charcoal/70">
              No custom cake requests yet.
            </div>
          ) : (
            bookings.map((b) => (
              <div key={b.id} className="card p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-bakery-orange">{b.booking_number}</span>
                  <StatusBadge status={b.status} />
                </div>
                <p className="font-semibold text-cocoa">{b.flavor}</p>
                <p className="text-xs text-bakery-charcoal/70">
                  {b.weight_kg} kg • {b.tiers} tier • {b.shape}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-cocoa/75">
                  <Calendar className="h-3.5 w-3.5 text-bakery-orange" />
                  {formatDate(b.delivery_date)} ({b.delivery_slot})
                </p>
                <p className="text-sm font-bold text-cocoa">Est: {formatINR(b.estimated_price)}</p>
                {b.owner_notes && (
                  <p className="rounded-lg bg-cream p-2 text-xs text-cocoa">
                    Baker note: {b.owner_notes}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
