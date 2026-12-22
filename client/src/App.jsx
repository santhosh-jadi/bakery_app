import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Boxes,
  CakeSlice,
  Tag,
  Settings,
  Users,
  CreditCard,
  MessageSquareWarning,
  ScrollText,
  Truck,
} from 'lucide-react';
import CustomerLayout from './layouts/CustomerLayout.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';
import { Spinner } from './components/common/UI.jsx';

import HomePage from './pages/public/HomePage.jsx';
import LoginPage from './pages/public/LoginPage.jsx';
import RegisterPage from './pages/public/RegisterPage.jsx';
import {
  OffersPage,
  AboutPage,
  ContactPage,
  FaqPage,
  PolicyPage,
} from './pages/public/InfoPages.jsx';

// Route-level code splitting for heavier customer & role dashboard bundles
const MenuPage = lazy(() => import('./pages/customer/MenuPage.jsx'));
const ProductDetailPage = lazy(() => import('./pages/customer/ProductDetailPage.jsx'));
const CartCheckoutPage = lazy(() => import('./pages/customer/CartCheckoutPage.jsx'));
const CustomCakePage = lazy(() => import('./pages/customer/CustomCakePage.jsx'));
const OrdersPage = lazy(() => import('./pages/customer/OrdersPage.jsx'));
const OrderTrackingPage = lazy(() => import('./pages/customer/OrderTrackingPage.jsx'));
const WishlistPage = lazy(() => import('./pages/customer/WishlistPage.jsx'));
const ProfilePage = lazy(() => import('./pages/customer/ProfilePage.jsx'));

const OwnerOverview = lazy(() =>
  import('./pages/owner/OwnerPages.jsx').then((m) => ({ default: m.OwnerOverview }))
);
const OwnerOrdersPage = lazy(() =>
  import('./pages/owner/OwnerPages.jsx').then((m) => ({ default: m.OwnerOrdersPage }))
);
const OwnerProductsPage = lazy(() =>
  import('./pages/owner/OwnerPages.jsx').then((m) => ({ default: m.OwnerProductsPage }))
);
const OwnerInventoryPage = lazy(() =>
  import('./pages/owner/OwnerPages.jsx').then((m) => ({ default: m.OwnerInventoryPage }))
);
const OwnerCakeBookingsPage = lazy(() =>
  import('./pages/owner/OwnerPages.jsx').then((m) => ({ default: m.OwnerCakeBookingsPage }))
);
const OwnerCouponsPage = lazy(() =>
  import('./pages/owner/OwnerPages.jsx').then((m) => ({ default: m.OwnerCouponsPage }))
);
const OwnerSettingsPage = lazy(() =>
  import('./pages/owner/OwnerPages.jsx').then((m) => ({ default: m.OwnerSettingsPage }))
);

const AdminOverview = lazy(() =>
  import('./pages/admin/AdminPages.jsx').then((m) => ({ default: m.AdminOverview }))
);
const AdminUsersPage = lazy(() =>
  import('./pages/admin/AdminPages.jsx').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminPaymentsPage = lazy(() =>
  import('./pages/admin/AdminPages.jsx').then((m) => ({ default: m.AdminPaymentsPage }))
);
const AdminComplaintsPage = lazy(() =>
  import('./pages/admin/AdminPages.jsx').then((m) => ({ default: m.AdminComplaintsPage }))
);
const AdminAuditLogsPage = lazy(() =>
  import('./pages/admin/AdminPages.jsx').then((m) => ({ default: m.AdminAuditLogsPage }))
);

const DeliveryDashboard = lazy(() =>
  import('./pages/delivery/DeliveryPages.jsx').then((m) => ({ default: m.DeliveryDashboard }))
);

const OWNER_NAV = [
  { to: '/owner', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/owner/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/owner/products', label: 'Products', icon: Package },
  { to: '/owner/inventory', label: 'Inventory', icon: Boxes },
  { to: '/owner/custom-cakes', label: 'Cake Bookings', icon: CakeSlice },
  { to: '/owner/coupons', label: 'Coupons', icon: Tag },
  { to: '/owner/settings', label: 'Settings', icon: Settings },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Platform Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Manage Users', icon: Users },
  { to: '/admin/orders', label: 'Monitor Orders', icon: ShoppingBag },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/complaints', label: 'Complaints', icon: MessageSquareWarning },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText },
];

const DELIVERY_NAV = [
  { to: '/delivery', label: 'My Deliveries', icon: Truck, end: true },
];

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<Spinner label="Loading page..." />}>
        <Routes>
          {/* Customer / Public Storefront */}
          <Route element={<CustomerLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartCheckoutPage />} />
            <Route path="/custom-cakes" element={<CustomCakePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/offers" element={<OffersPage />} />
            <Route path="/specials" element={<MenuPage />} />
            <Route path="/best-sellers" element={<MenuPage />} />
            <Route path="/search" element={<MenuPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/location" element={<ContactPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/privacy" element={<PolicyPage kind="privacy" />} />
            <Route path="/terms" element={<PolicyPage kind="terms" />} />
            <Route path="/refund-policy" element={<PolicyPage kind="refund" />} />
            <Route
              path="/orders"
              element={
                <ProtectedRoute>
                  <OrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orders/:id"
              element={
                <ProtectedRoute>
                  <OrderTrackingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/wishlist"
              element={
                <ProtectedRoute>
                  <WishlistPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Owner Portal */}
          <Route
            path="/owner"
            element={
              <ProtectedRoute roles={['owner', 'admin']}>
                <DashboardLayout title="Owner Dashboard" roleBadge="Owner Portal" navItems={OWNER_NAV} />
              </ProtectedRoute>
            }
          >
            <Route index element={<OwnerOverview />} />
            <Route path="orders" element={<OwnerOrdersPage />} />
            <Route path="products" element={<OwnerProductsPage />} />
            <Route path="inventory" element={<OwnerInventoryPage />} />
            <Route path="custom-cakes" element={<OwnerCakeBookingsPage />} />
            <Route path="coupons" element={<OwnerCouponsPage />} />
            <Route path="settings" element={<OwnerSettingsPage />} />
          </Route>

          {/* Admin Portal */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <DashboardLayout title="Admin Control Center" roleBadge="Admin Portal" navItems={ADMIN_NAV} />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminOverview />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="orders" element={<OwnerOrdersPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="complaints" element={<AdminComplaintsPage />} />
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
          </Route>

          {/* Delivery Personnel Portal */}
          <Route
            path="/delivery"
            element={
              <ProtectedRoute roles={['delivery']}>
                <DashboardLayout
                  title="Delivery Partner Portal"
                  roleBadge="Delivery"
                  navItems={DELIVERY_NAV}
                />
              </ProtectedRoute>
            }
          >
            <Route index element={<DeliveryDashboard />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
