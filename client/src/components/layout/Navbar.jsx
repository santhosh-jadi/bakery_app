import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  User,
  LogOut,
  Menu,
  X,
  Cake,
  LayoutDashboard,
  Heart,
  Info,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useCart } from '../../contexts/CartContext.jsx';
import CartDrawer from '../cart/CartDrawer.jsx';

export default function Navbar() {
  const { user, logout, isDemoMode } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const dashboardPath =
    user?.role === 'owner'
      ? '/owner'
      : user?.role === 'admin'
        ? '/admin'
        : user?.role === 'delivery'
          ? '/delivery'
          : null;

  const navCls = ({ isActive }) =>
    `text-sm font-semibold transition ${
      isActive ? 'text-bakery-orange' : 'text-cocoa/85 hover:text-bakery-orange'
    }`;

  return (
    <>
      <div className="bg-cocoa text-cream px-4 py-1.5 text-center text-xs font-medium">
        <span className="inline-flex flex-wrap items-center justify-center gap-2">
          <Info className="h-3.5 w-3.5 text-bakery-gold shrink-0" />
          <span>
            Free local delivery above ₹499 • Use code <strong className="text-bakery-gold">SHIVAM10</strong> for 10% off
            {isDemoMode && ' (Demo Mode)'}
          </span>
        </span>
      </div>

      <header className="sticky top-0 z-40 border-b border-cocoa/10 bg-cream-soft/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cocoa text-bakery-gold shadow-sm">
              <Cake className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block font-display text-lg font-bold tracking-wide text-cocoa">
                SHIVAM BAKERY
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-bakery-orange">
                Freshly Baked Daily
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-5 md:flex">
            <NavLink to="/" end className={navCls}>Home</NavLink>
            <NavLink to="/menu" className={navCls}>Menu</NavLink>
            <NavLink to="/offers" className={navCls}>Offers</NavLink>
            <NavLink to="/custom-cakes" className={navCls}>Custom Cakes</NavLink>
            {user && <NavLink to="/orders" className={navCls}>Orders</NavLink>}
            {user && <NavLink to="/wishlist" className={navCls}>Wishlist</NavLink>}
            {dashboardPath && (
              <NavLink to={dashboardPath} className="btn-secondary !py-1.5 !px-3 !text-xs">
                <LayoutDashboard className="h-3.5 w-3.5" />
                {user.role.toUpperCase()} Portal
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open cart drawer"
              className="relative flex h-10 items-center gap-1.5 rounded-xl border border-cocoa/15 bg-cream px-3 text-sm font-semibold text-cocoa hover:bg-cream-deep"
            >
              <ShoppingBag className="h-4 w-4 text-bakery-orange" />
              <span className="hidden sm:inline">Cart</span>
              {itemCount > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-bakery-orange px-1 text-[11px] font-bold text-white">
                  {itemCount}
                </span>
              )}
            </button>

            {user ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to="/profile"
                  className="flex h-10 items-center gap-2 rounded-xl border border-cocoa/10 bg-white px-3 text-sm font-semibold text-cocoa hover:bg-cream"
                >
                  <User className="h-4 w-4 text-bakery-orange" />
                  <span className="max-w-[110px] truncate">{user.full_name.split(' ')[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  title="Sign out"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-cocoa/10 bg-white text-cocoa/70 hover:bg-rose-50 hover:text-rose-700"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link to="/login" className="btn-primary !py-2 !px-4 !text-xs sm:!text-sm">
                Sign In
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-cocoa/15 text-cocoa md:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-cocoa/10 bg-cream-soft px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              <Link to="/" onClick={() => setMenuOpen(false)} className="text-sm font-semibold text-cocoa">Home</Link>
              <Link to="/menu" onClick={() => setMenuOpen(false)} className="text-sm font-semibold text-cocoa">Menu</Link>
              <Link to="/offers" onClick={() => setMenuOpen(false)} className="text-sm font-semibold text-cocoa">Offers & Combos</Link>
              <Link to="/custom-cakes" onClick={() => setMenuOpen(false)} className="text-sm font-semibold text-cocoa">Custom Cakes</Link>
              {user ? (
                <>
                  <Link to="/orders" onClick={() => setMenuOpen(false)} className="text-sm font-semibold text-cocoa">My Orders</Link>
                  <Link to="/wishlist" onClick={() => setMenuOpen(false)} className="flex items-center gap-1.5 text-sm font-semibold text-cocoa">
                    <Heart className="h-4 w-4 text-bakery-orange" /> Wishlist
                  </Link>
                  <Link to="/profile" onClick={() => setMenuOpen(false)} className="text-sm font-semibold text-cocoa">Profile & Loyalty</Link>
                  {dashboardPath && (
                    <Link to={dashboardPath} onClick={() => setMenuOpen(false)} className="text-sm font-semibold text-bakery-orange">
                      Open {user.role.toUpperCase()} Portal
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                      navigate('/');
                    }}
                    className="mt-1 text-left text-sm font-semibold text-rose-700"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-primary mt-1">
                  Sign In / Register
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <CartDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}
