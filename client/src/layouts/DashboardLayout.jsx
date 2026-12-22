import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Cake, LogOut, Menu, X, Store, ShieldCheck, Truck, ChefHat } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function DashboardLayout({ title, roleBadge, navItems }) {
  const { user, logout, isDemoMode } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const RoleIcon =
    user?.role === 'admin' ? ShieldCheck : user?.role === 'delivery' ? Truck : ChefHat;

  const linkCls = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
      isActive
        ? 'bg-bakery-orange text-white shadow-sm'
        : 'text-cream/80 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <div className="flex min-h-screen bg-cream-soft">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-cocoa text-cream transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-bakery-orange text-white">
              <Cake className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block font-display text-sm font-bold tracking-wide">
                SHIVAM BAKERY
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-widest text-bakery-gold">
                {roleBadge}
              </span>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={linkCls}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-2">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-cream hover:bg-white/20"
          >
            <Store className="h-4 w-4 text-bakery-gold" />
            View Customer Storefront
          </Link>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-cocoa/10 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-cocoa/15 text-cocoa lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-bold text-cocoa sm:text-xl">{title}</h1>
            {isDemoMode && (
              <span className="hidden rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 sm:inline">
                Demo Mode
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-cocoa">{user?.full_name}</p>
              <p className="text-[11px] font-medium uppercase tracking-wide text-bakery-orange">
                {user?.role}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream text-cocoa">
              <RoleIcon className="h-4 w-4" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
