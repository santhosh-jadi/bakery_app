import { useEffect, useState } from 'react';
import { Users, ShieldAlert, IndianRupee, MessageSquareWarning } from 'lucide-react';
import { api } from '../../services/api.js';
import { formatINR, formatDateTime } from '../../utils/format.js';
import { Spinner, StatCard, StatusBadge } from '../../components/common/UI.jsx';

export function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading platform overview..." />;
  const m = data?.metrics || {};

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Gross Revenue" value={formatINR(m.total_revenue)} icon={IndianRupee} tone="orange" />
        <StatCard label="Customers" value={m.customers_count ?? 0} icon={Users} tone="cocoa" />
        <StatCard label="Open Complaints" value={m.open_complaints ?? 0} icon={MessageSquareWarning} tone="gold" />
        <StatCard label="Delivery Partners" value={m.delivery_partners_count ?? 0} icon={ShieldAlert} tone="green" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="text-base font-bold text-cocoa">Users by Role</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {(data?.users_by_role || []).map((row) => (
              <div key={row.role} className="rounded-xl bg-cream p-4">
                <p className="text-xs font-bold uppercase text-bakery-orange">{row.role}</p>
                <p className="mt-1 text-2xl font-bold text-cocoa">{row.count}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-base font-bold text-cocoa">Recent Audit Logs</h2>
          <div className="mt-4 divide-y divide-cocoa/10 text-sm">
            {(data?.recent_audit_logs || []).length === 0 ? (
              <p className="text-bakery-charcoal/65">No audit events recorded yet.</p>
            ) : (
              data.recent_audit_logs.map((log) => (
                <div key={log.id} className="py-2.5">
                  <p className="font-semibold text-cocoa">{log.action}</p>
                  <p className="text-xs text-bakery-charcoal/60">
                    {log.actor_name} ({log.actor_role || 'system'}) • {formatDateTime(log.created_at)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const load = () => api.get('/admin/users').then((res) => setUsers(res.data.data || []));
  useEffect(() => {
    load();
  }, []);

  const toggleActive = async (u) => {
    await api.patch(`/admin/users/${u.id}`, { is_active: !u.is_active });
    load();
  };

  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-cocoa/10 bg-cream text-xs uppercase text-cocoa/75">
          <tr>
            <th className="px-4 py-3">Name</th>
            <th className="px-4 py-3">Email</th>
            <th className="px-4 py-3">Role</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-cocoa/10">
          {users.map((u) => (
            <tr key={u.id}>
              <td className="px-4 py-3 font-semibold text-cocoa">{u.full_name}</td>
              <td className="px-4 py-3 text-bakery-charcoal/70">{u.email}</td>
              <td className="px-4 py-3 uppercase text-xs font-bold text-bakery-orange">{u.role}</td>
              <td className="px-4 py-3">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                  {u.is_active ? 'Active' : 'Suspended'}
                </span>
              </td>
              <td className="px-4 py-3 text-right">
                <button onClick={() => toggleActive(u)} className="btn-secondary !py-1 !px-3 !text-xs">
                  {u.is_active ? 'Suspend' : 'Restore'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminPaymentsPage() {
  const [payments, setPayments] = useState([]);
  useEffect(() => {
    api.get('/admin/payments').then((res) => setPayments(res.data.data || []));
  }, []);

  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[600px] text-left text-sm">
        <thead className="border-b border-cocoa/10 bg-cream text-xs uppercase text-cocoa/75">
          <tr>
            <th className="px-4 py-3">Order</th>
            <th className="px-4 py-3">Provider</th>
            <th className="px-4 py-3">Amount</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Date</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-cocoa/10">
          {payments.length === 0 ? (
            <tr><td colSpan={5} className="px-4 py-8 text-center text-bakery-charcoal/65">No payments recorded yet.</td></tr>
          ) : (
            payments.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-mono font-semibold text-cocoa">{p.order_number}</td>
                <td className="px-4 py-3 uppercase text-xs font-bold">{p.provider}</td>
                <td className="px-4 py-3 font-bold text-cocoa">{formatINR(p.amount)}</td>
                <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                <td className="px-4 py-3 text-xs text-bakery-charcoal/65">{formatDateTime(p.created_at)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function AdminComplaintsPage() {
  const [list, setList] = useState([]);
  const load = () => api.get('/complaints').then((res) => setList(res.data.data || []));
  useEffect(() => {
    load();
  }, []);

  const resolve = async (id) => {
    await api.patch(`/complaints/${id}`, {
      status: 'resolved',
      resolution_note: 'Reviewed and resolved by admin team.',
    });
    load();
  };

  return (
    <div className="space-y-4">
      {list.length === 0 ? (
        <div className="card p-10 text-center text-sm text-bakery-charcoal/65">No complaints open.</div>
      ) : (
        list.map((c) => (
          <div key={c.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-bakery-orange">{c.ticket_number}</span>
                <StatusBadge status={c.status} />
              </div>
              <p className="mt-1 font-bold text-cocoa">{c.subject}</p>
              <p className="text-xs text-bakery-charcoal/70">{c.user_name}: {c.description}</p>
            </div>
            {c.status !== 'resolved' && (
              <button onClick={() => resolve(c.id)} className="btn-primary !py-1.5 !px-3 !text-xs">
                Mark Resolved
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
}

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    api.get('/admin/audit-logs').then((res) => setLogs(res.data.data || []));
  }, []);

  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[600px] text-left text-sm">
        <thead className="border-b border-cocoa/10 bg-cream text-xs uppercase text-cocoa/75">
          <tr>
            <th className="px-4 py-3">Action</th>
            <th className="px-4 py-3">Actor</th>
            <th className="px-4 py-3">Entity</th>
            <th className="px-4 py-3">Time</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-cocoa/10">
          {logs.map((l) => (
            <tr key={l.id}>
              <td className="px-4 py-3 font-mono text-xs font-bold text-cocoa">{l.action}</td>
              <td className="px-4 py-3 text-xs">{l.actor_name} ({l.actor_role || 'sys'})</td>
              <td className="px-4 py-3 text-xs text-bakery-charcoal/70">{l.entity_type}</td>
              <td className="px-4 py-3 text-xs text-bakery-charcoal/60">{formatDateTime(l.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
