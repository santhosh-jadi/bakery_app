-- ============================================================
-- SHIVAM BAKERY — Row Level Security (RLS) Policies
-- Migration: 20261222000002_rls_policies.sql
-- ============================================================

-- Helper function to check current user's role safely
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS user_role AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN AS $$
  SELECT COALESCE(public.current_user_role() IN ('owner', 'admin'), FALSE)
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_menu_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_cake_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_settings ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY "Users can read own profile" ON profiles
  FOR SELECT USING (auth.uid() = id OR public.is_staff());
CREATE POLICY "Users can update own profile non-role" ON profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = (SELECT role FROM profiles WHERE id = auth.uid()));
CREATE POLICY "Admins can manage all profiles" ON profiles
  FOR ALL USING (public.current_user_role() = 'admin');

-- ADDRESSES
CREATE POLICY "Users manage own addresses" ON addresses
  FOR ALL USING (auth.uid() = user_id OR public.is_staff());

-- CATALOG (Public read, staff write)
CREATE POLICY "Public read categories" ON categories FOR SELECT USING (TRUE);
CREATE POLICY "Staff manage categories" ON categories FOR ALL USING (public.is_staff());

CREATE POLICY "Public read menu_slots" ON menu_slots FOR SELECT USING (TRUE);
CREATE POLICY "Staff manage menu_slots" ON menu_slots FOR ALL USING (public.is_staff());

CREATE POLICY "Public read products" ON products FOR SELECT USING (TRUE);
CREATE POLICY "Staff manage products" ON products FOR ALL USING (public.is_staff());

CREATE POLICY "Public read product_menu_slots" ON product_menu_slots FOR SELECT USING (TRUE);
CREATE POLICY "Staff manage product_menu_slots" ON product_menu_slots FOR ALL USING (public.is_staff());

-- WISHLISTS & CART
CREATE POLICY "Users manage own wishlists" ON wishlists FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users manage own cart" ON cart_items FOR ALL USING (auth.uid() = user_id);

-- COUPONS
CREATE POLICY "Authenticated read active coupons" ON coupons
  FOR SELECT USING (is_active = TRUE OR public.is_staff());
CREATE POLICY "Staff manage coupons" ON coupons FOR ALL USING (public.is_staff());

-- ORDERS
CREATE POLICY "Customers read own orders" ON orders
  FOR SELECT USING (
    auth.uid() = customer_id
    OR public.is_staff()
    OR EXISTS (
      SELECT 1 FROM delivery_assignments da
      WHERE da.order_id = orders.id AND da.partner_id = auth.uid()
    )
  );
CREATE POLICY "Customers create own orders" ON orders
  FOR INSERT WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "Staff update orders" ON orders
  FOR UPDATE USING (public.is_staff());

-- ORDER ITEMS & HISTORY
CREATE POLICY "Authorized read order_items" ON order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders o WHERE o.id = order_items.order_id AND (
        o.customer_id = auth.uid() OR public.is_staff()
        OR EXISTS (SELECT 1 FROM delivery_assignments da WHERE da.order_id = o.id AND da.partner_id = auth.uid())
      )
    )
  );
CREATE POLICY "Authorized read order_status_history" ON order_status_history
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders o WHERE o.id = order_status_history.order_id AND (
        o.customer_id = auth.uid() OR public.is_staff()
      )
    )
  );

-- CUSTOM CAKE BOOKINGS
CREATE POLICY "Customers read own cake bookings" ON custom_cake_bookings
  FOR SELECT USING (auth.uid() = customer_id OR public.is_staff());
CREATE POLICY "Customers create cake bookings" ON custom_cake_bookings
  FOR INSERT WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "Staff manage cake bookings" ON custom_cake_bookings
  FOR ALL USING (public.is_staff());

-- DELIVERY PARTNERS & ASSIGNMENTS
CREATE POLICY "Delivery partners read/update own profile" ON delivery_partners
  FOR ALL USING (auth.uid() = user_id OR public.is_staff());
CREATE POLICY "Delivery read own assignments" ON delivery_assignments
  FOR SELECT USING (auth.uid() = partner_id OR public.is_staff());
CREATE POLICY "Delivery update own assignments" ON delivery_assignments
  FOR UPDATE USING (auth.uid() = partner_id OR public.is_staff());
CREATE POLICY "Staff manage assignments" ON delivery_assignments
  FOR ALL USING (public.is_staff());

-- PAYMENTS
CREATE POLICY "Customers read own payments" ON payments
  FOR SELECT USING (auth.uid() = customer_id OR public.is_staff());
CREATE POLICY "Staff manage payments" ON payments
  FOR ALL USING (public.is_staff());

-- REVIEWS
CREATE POLICY "Public read approved reviews" ON reviews
  FOR SELECT USING (is_approved = TRUE OR auth.uid() = customer_id OR public.is_staff());
CREATE POLICY "Customers insert own reviews" ON reviews
  FOR INSERT WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "Staff moderate reviews" ON reviews
  FOR ALL USING (public.is_staff());

-- LOYALTY TRANSACTIONS
CREATE POLICY "Users read own loyalty transactions" ON loyalty_transactions
  FOR SELECT USING (auth.uid() = user_id OR public.is_staff());

-- COMPLAINTS
CREATE POLICY "Users manage own complaints" ON complaints
  FOR SELECT USING (auth.uid() = user_id OR public.is_staff());
CREATE POLICY "Users create complaints" ON complaints
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Staff manage complaints" ON complaints
  FOR ALL USING (public.is_staff());

-- INVENTORY & AUDIT LOGS
CREATE POLICY "Staff read inventory logs" ON inventory_logs
  FOR SELECT USING (public.is_staff());
CREATE POLICY "Admins read audit logs" ON audit_logs
  FOR SELECT USING (public.current_user_role() = 'admin');

-- BUSINESS SETTINGS
CREATE POLICY "Public read public settings" ON business_settings
  FOR SELECT USING (TRUE);
CREATE POLICY "Staff manage settings" ON business_settings
  FOR ALL USING (public.is_staff());
