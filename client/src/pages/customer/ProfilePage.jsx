import { useEffect, useState } from 'react';
import { Gift, MapPin, Trash2, MessageSquareWarning, User } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { formatDateTime } from '../../utils/format.js';
import { Alert, StatusBadge } from '../../components/common/UI.jsx';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState({ full_name: user?.full_name || '', phone: user?.phone || '' });
  const [addresses, setAddresses] = useState([]);
  const [loyalty, setLoyalty] = useState({ points_balance: 0, transactions: [] });
  const [complaints, setComplaints] = useState([]);
  const [complaintForm, setComplaintForm] = useState({ subject: '', description: '', priority: 'medium' });
  const [feedback, setFeedback] = useState(null);

  const loadAll = () => {
    Promise.all([
      api.get('/auth/addresses'),
      api.get('/loyalty/me'),
      api.get('/complaints/my'),
    ]).then(([aRes, lRes, cRes]) => {
      setAddresses(aRes.data.data || []);
      setLoyalty(lRes.data.data || { points_balance: 0, transactions: [] });
      setComplaints(cRes.data.data || []);
    });
  };

  useEffect(() => {
    loadAll();
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.patch('/auth/profile', profile);
      await refreshUser();
      setFeedback({ type: 'success', message: 'Profile updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  const submitComplaint = async (e) => {
    e.preventDefault();
    try {
      await api.post('/complaints', complaintForm);
      setComplaintForm({ subject: '', description: '', priority: 'medium' });
      setFeedback({ type: 'success', message: 'Support ticket submitted.' });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <h1 className="text-3xl font-bold text-cocoa">My Account & Rewards</h1>

      {feedback && (
        <Alert type={feedback.type} message={feedback.message} onClose={() => setFeedback(null)} />
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveProfile} className="card p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-cocoa">
            <User className="h-5 w-5 text-bakery-orange" /> Profile Details
          </h2>
          <div>
            <label className="label-text">Full Name</label>
            <input
              value={profile.full_name}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Email</label>
            <input value={user?.email || ''} disabled className="input-field bg-cream-soft opacity-75" />
          </div>
          <div>
            <label className="label-text">Phone</label>
            <input
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="input-field"
            />
          </div>
          <button type="submit" className="btn-primary">Save Profile</button>
        </form>

        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-cocoa">
              <Gift className="h-5 w-5 text-bakery-orange" /> Loyalty Points
            </h2>
            <span className="rounded-full bg-cream px-4 py-1.5 text-lg font-bold text-cocoa">
              {loyalty.points_balance} pts
            </span>
          </div>
          <p className="text-xs text-bakery-charcoal/65">
            1 point = ₹{loyalty.point_value_inr || 1} discount on checkout. Earn 5 points per ₹100 on delivered orders.
          </p>
          <div className="max-h-56 divide-y divide-cocoa/10 overflow-y-auto">
            {loyalty.transactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-medium text-cocoa">{tx.description}</p>
                  <p className="text-xs text-bakery-charcoal/55">{formatDateTime(tx.created_at)}</p>
                </div>
                <span className={`font-bold ${tx.points >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {tx.points >= 0 ? `+${tx.points}` : tx.points}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Saved Addresses */}
      <div className="card p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-cocoa">
          <MapPin className="h-5 w-5 text-bakery-orange" /> Saved Addresses
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {addresses.map((addr) => (
            <div key={addr.id} className="rounded-xl border border-cocoa/15 bg-cream-soft p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-bakery-orange">{addr.label}</span>
                <button
                  onClick={async () => {
                    await api.delete(`/auth/addresses/${addr.id}`);
                    loadAll();
                  }}
                  className="text-cocoa/45 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 text-sm font-semibold text-cocoa">{addr.recipient_name}</p>
              <p className="text-xs text-bakery-charcoal/70">
                {addr.line1}, {addr.city}, {addr.state} - {addr.pincode}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Support / Complaints */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={submitComplaint} className="card p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-cocoa">
            <MessageSquareWarning className="h-5 w-5 text-bakery-orange" /> Raise a Support Ticket
          </h2>
          <input
            required
            placeholder="Subject (e.g., Missing item in order)"
            value={complaintForm.subject}
            onChange={(e) => setComplaintForm({ ...complaintForm, subject: e.target.value })}
            className="input-field"
          />
          <textarea
            required
            rows={3}
            placeholder="Describe your issue (at least 10 characters)"
            value={complaintForm.description}
            onChange={(e) => setComplaintForm({ ...complaintForm, description: e.target.value })}
            className="input-field"
          />
          <button type="submit" className="btn-secondary">Submit Ticket</button>
        </form>

        <div className="card p-6">
          <h2 className="text-lg font-bold text-cocoa">My Tickets</h2>
          <div className="mt-4 space-y-3">
            {complaints.length === 0 ? (
              <p className="text-sm text-bakery-charcoal/65">No support tickets raised.</p>
            ) : (
              complaints.map((c) => (
                <div key={c.id} className="rounded-xl border border-cocoa/10 bg-cream-soft p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-cocoa">{c.ticket_number}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="mt-1 text-sm font-semibold text-cocoa">{c.subject}</p>
                  {c.resolution_note && (
                    <p className="mt-1 text-xs text-emerald-700">Resolution: {c.resolution_note}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
