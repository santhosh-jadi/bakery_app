import { Loader2, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { ORDER_STATUS_STYLES, statusLabel } from '../../utils/format.js';

export function Spinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-cocoa/70">
      <Loader2 className="h-7 w-7 animate-spin text-bakery-orange" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function StatusBadge({ status }) {
  const cls = ORDER_STATUS_STYLES[status] || 'bg-stone-100 text-stone-700 border-stone-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {statusLabel(status)}
    </span>
  );
}

export function Alert({ type = 'info', message, onClose }) {
  if (!message) return null;
  const styles = {
    error: 'bg-rose-50 text-rose-800 border-rose-200',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    info: 'bg-cream text-cocoa border-bakery-gold/50',
  };
  const Icon = type === 'error' ? AlertCircle : type === 'success' ? CheckCircle2 : Info;
  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${styles[type]}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span className="flex-1">{message}</span>
      {onClose && (
        <button onClick={onClose} className="text-xs font-semibold underline opacity-70 hover:opacity-100">
          Dismiss
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-cream text-bakery-orange">
          <Icon className="h-7 w-7" />
        </div>
      )}
      <h3 className="text-lg font-semibold text-cocoa">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-bakery-charcoal/70">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function StatCard({ label, value, subtext, icon: Icon, tone = 'cocoa' }) {
  const tones = {
    cocoa: 'bg-cream text-cocoa',
    orange: 'bg-orange-50 text-bakery-orange',
    gold: 'bg-amber-50 text-amber-700',
    green: 'bg-emerald-50 text-emerald-700',
  };
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-bakery-charcoal/60">{label}</p>
          <p className="mt-1.5 text-2xl font-bold text-cocoa">{value}</p>
          {subtext && <p className="mt-1 text-xs text-bakery-charcoal/60">{subtext}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}

export function EgglessBadge({ isEggless }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        isEggless ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${isEggless ? 'bg-emerald-600' : 'bg-amber-600'}`} />
      {isEggless ? 'Eggless' : 'Contains Egg'}
    </span>
  );
}
