import { useEffect, useState } from 'react';
import { Truck, IndianRupee, MapPin, ExternalLink, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api.js';
import { formatINR } from '../../utils/format.js';
import { Spinner, StatCard, StatusBadge, Alert } from '../../components/common/UI.jsx';

export function DeliveryDashboard() {
  const [profile, setProfile] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [otpInputs, setOtpInputs] = useState({});
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const load = () => {
    Promise.all([api.get('/delivery/me'), api.get('/delivery/assignments')])
      .then(([pRes, aRes]) => {
        setProfile(pRes.data.data);
        setAssignments(aRes.data.data || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleAvailability = async () => {
    const res = await api.patch('/delivery/availability', {
      is_available: !profile.is_available,
    });
    setProfile(res.data.data);
  };

  const shareCurrentLocation = () => {
    if (!navigator.geolocation) {
      setFeedback({ type: 'error', message: 'Geolocation is not supported on this device.' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await api.patch('/delivery/location', {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
          setFeedback({ type: 'success', message: 'Live GPS location updated for active deliveries.' });
        } catch (err) {
          setFeedback({ type: 'error', message: getErrorMessage(err) });
        }
      },
      () => {
        setFeedback({
          type: 'info',
          message: 'Location permission denied. Live tracking remains disabled.',
        });
      }
    );
  };

  const respond = async (id, decision) => {
    try {
      await api.patch(`/delivery/assignments/${id}/respond`, { decision });
      setFeedback({ type: 'success', message: `Assignment ${decision}ed.` });
      load();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/delivery/assignments/${id}/status`, { status });
      setFeedback({ type: 'success', message: 'Delivery status updated.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  const verifyOtp = async (id) => {
    setFeedback(null);
    try {
      const otp = otpInputs[id] || '';
      await api.post(`/delivery/assignments/${id}/verify-otp`, { otp });
      setFeedback({ type: 'success', message: 'OTP verified! Delivery completed and earnings credited.' });
      setOtpInputs({ ...otpInputs, [id]: '' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  if (loading) return <Spinner label="Loading delivery portal..." />;

  const active = assignments.filter((a) => !['delivered', 'rejected'].includes(a.status));
  const completed = assignments.filter((a) => a.status === 'delivered');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 card p-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-bakery-orange">
            Availability Status
          </p>
          <p className="text-lg font-bold text-cocoa">
            {profile?.is_available ? 'Online — Ready for Assignments' : 'Offline — Paused'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={shareCurrentLocation} className="btn-secondary">
            <MapPin className="h-4 w-4 text-bakery-orange" /> Share Live Location
          </button>
          <button
            onClick={toggleAvailability}
            className={profile?.is_available ? 'btn-primary' : 'btn-accent'}
          >
            {profile?.is_available ? 'Go Offline' : 'Go Online'}
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Active Deliveries" value={active.length} icon={Truck} tone="orange" />
        <StatCard label="Completed Deliveries" value={profile?.total_deliveries ?? completed.length} icon={CheckCircle2} tone="green" />
        <StatCard label="Total Earnings" value={formatINR(profile?.total_earnings ?? 0)} icon={IndianRupee} tone="gold" />
      </div>

      {feedback && <Alert type={feedback.type} message={feedback.message} onClose={() => setFeedback(null)} />}

      <div className="space-y-4">
        <h2 className="text-lg font-bold text-cocoa">Assigned Orders ({active.length})</h2>
        {active.length === 0 ? (
          <div className="card p-8 text-center text-sm text-bakery-charcoal/70">
            No active deliveries assigned right now.
          </div>
        ) : (
          active.map((a) => (
            <div key={a.id} className="card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-cocoa">{a.order_number}</span>
                    <StatusBadge status={a.status} />
                  </div>
                  <p className="mt-1 text-sm font-semibold text-cocoa">{a.customer_name} • {a.customer_phone}</p>
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-bakery-charcoal/75">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-bakery-orange" />
                    Drop: {a.drop_address_snapshot?.line1}, {a.drop_address_snapshot?.city} - {a.drop_address_snapshot?.pincode}
                  </p>
                  <p className="mt-1 text-xs text-cocoa/65">Pickup: {a.pickup_address}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-emerald-700">Earn: {formatINR(a.delivery_fee_earned)}</p>
                  <p className="text-xs text-bakery-charcoal/65">
                    {a.payment_method.toUpperCase()} ({formatINR(a.order_total)})
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cocoa/10 pt-3">
                <div className="flex flex-wrap gap-2">
                  {a.status === 'assigned' && (
                    <>
                      <button onClick={() => respond(a.id, 'accept')} className="btn-accent !py-1.5 !px-3.5 !text-xs">
                        Accept Assignment
                      </button>
                      <button onClick={() => respond(a.id, 'reject')} className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700">
                        Reject
                      </button>
                    </>
                  )}
                  {a.status === 'accepted' && (
                    <button onClick={() => updateStatus(a.id, 'picked_up')} className="btn-primary !py-1.5 !px-3.5 !text-xs">
                      Mark Picked Up
                    </button>
                  )}
                  {a.status === 'picked_up' && (
                    <button onClick={() => updateStatus(a.id, 'out_for_delivery')} className="btn-primary !py-1.5 !px-3.5 !text-xs">
                      Out for Delivery
                    </button>
                  )}
                  {a.maps_url && (
                    <a
                      href={a.maps_url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary !py-1.5 !px-3 !text-xs"
                    >
                      Navigate <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                {['accepted', 'picked_up', 'out_for_delivery'].includes(a.status) && (
                  <div className="flex items-center gap-2">
                    <input
                      maxLength={6}
                      placeholder="6-digit OTP"
                      value={otpInputs[a.id] || ''}
                      onChange={(e) =>
                        setOtpInputs({ ...otpInputs, [a.id]: e.target.value.replace(/\D/g, '') })
                      }
                      className="input-field !w-32 !py-1.5 font-mono text-center tracking-widest"
                    />
                    <button
                      onClick={() => verifyOtp(a.id)}
                      className="btn-accent !py-1.5 !px-3 !text-xs"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" /> Complete
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {completed.length > 0 && (
        <div className="card p-5">
          <h3 className="text-base font-bold text-cocoa">Completed Deliveries</h3>
          <div className="mt-3 divide-y divide-cocoa/10 text-sm">
            {completed.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2.5">
                <span className="font-mono font-semibold text-cocoa">{a.order_number}</span>
                <span className="font-bold text-emerald-700">+{formatINR(a.delivery_fee_earned)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
