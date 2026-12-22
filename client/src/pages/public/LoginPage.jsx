import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Cake, LogIn } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { getErrorMessage } from '../../services/api.js';
import { Alert } from '../../components/common/UI.jsx';

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@shivambakery.demo' },
  { label: 'Owner', email: 'owner@shivambakery.demo' },
  { label: 'Admin', email: 'admin@shivambakery.demo' },
  { label: 'Delivery', email: 'delivery@shivambakery.demo' },
];

export default function LoginPage() {
  const { login, isDemoMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      const from = location.state?.from?.pathname;
      if (from) return navigate(from, { replace: true });
      if (user.role === 'owner') return navigate('/owner');
      if (user.role === 'admin') return navigate('/admin');
      if (user.role === 'delivery') return navigate('/delivery');
      return navigate('/');
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to sign in'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4 py-12">
      <div className="card w-full max-w-md p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-cocoa text-bakery-gold">
            <Cake className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-cocoa">Welcome Back</h1>
          <p className="mt-1 text-sm text-bakery-charcoal/70">
            Sign in to your SHIVAM BAKERY account
          </p>
        </div>

        {error && (
          <div className="mb-4">
            <Alert type="error" message={error} onClose={() => setError('')} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="input-field"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            <LogIn className="h-4 w-4" />
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-bakery-charcoal/70">
          New to Shivam Bakery?{' '}
          <Link to="/register" className="font-semibold text-bakery-orange hover:underline">
            Create an account
          </Link>
        </p>

        {isDemoMode && (
          <div className="mt-6 rounded-xl border border-bakery-gold/50 bg-cream p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-cocoa">
              Demo Mode Accounts (Password: Bakery@123)
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.label}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('Bakery@123');
                  }}
                  className="rounded-lg border border-cocoa/15 bg-white px-2.5 py-1.5 text-xs font-semibold text-cocoa hover:border-bakery-orange hover:text-bakery-orange"
                >
                  Fill {acc.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
