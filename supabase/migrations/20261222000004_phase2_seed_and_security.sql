-- ============================================================
-- SHIVAM BAKERY — Phase 2 Security Hardening & Storage Policies
-- Migration: 20261222000004_phase2_seed_and_security.sql
-- ============================================================

-- 1. Harden handle_new_user() to PREVENT privilege escalation.
-- Public signup MUST ALWAYS create a 'customer' account; privileged
-- roles (owner, admin, delivery) can only be granted by an admin.
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'phone',
    'customer'::user_role
  )
  ON CONFLICT (id) DO NOTHING;

  -- Initialize loyalty account automatically
  INSERT INTO public.loyalty_accounts (user_id, points_balance, tier, lifetime_points)
  VALUES (NEW.id, 0, 'bronze', 0)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Complete RLS policies for all Phase 2 expansion tables
CREATE POLICY "Users manage own user_addresses" ON user_addresses
  FOR ALL USING (auth.uid() = user_id OR public.is_staff());

CREATE POLICY "Users read own loyalty_accounts" ON loyalty_accounts
  FOR SELECT USING (auth.uid() = user_id OR public.is_staff());

CREATE POLICY "Users manage own support_tickets" ON support_tickets
  FOR SELECT USING (auth.uid() = user_id OR public.is_staff());
CREATE POLICY "Users create support_tickets" ON support_tickets
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Staff update support_tickets" ON support_tickets
  FOR UPDATE USING (public.is_staff());

CREATE POLICY "Delivery read own delivery_profiles" ON delivery_profiles
  FOR SELECT USING (auth.uid() = user_id OR public.is_staff());
CREATE POLICY "Delivery update non-approval fields" ON delivery_profiles
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND is_approved = (SELECT is_approved FROM delivery_profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Staff manage delivery_profiles" ON delivery_profiles
  FOR ALL USING (public.is_staff());

CREATE POLICY "Staff manage cake_booking_images" ON cake_booking_images
  FOR ALL USING (public.is_staff() OR auth.uid() = uploaded_by);

CREATE POLICY "Public read bakery_settings" ON bakery_settings FOR SELECT USING (TRUE);
CREATE POLICY "Staff manage bakery_settings" ON bakery_settings FOR ALL USING (public.is_staff());

CREATE POLICY "Staff read/manage inventory" ON inventory FOR ALL USING (public.is_staff());
CREATE POLICY "Staff read inventory_transactions" ON inventory_transactions
  FOR SELECT USING (public.is_staff());

CREATE POLICY "Users read own coupon_redemptions" ON coupon_redemptions
  FOR SELECT USING (auth.uid() = user_id OR public.is_staff());

CREATE POLICY "Users create own delivery_feedback" ON delivery_feedback
  FOR INSERT WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "Staff read delivery_feedback" ON delivery_feedback
  FOR SELECT USING (public.is_staff() OR auth.uid() = customer_id);

CREATE POLICY "Users log product_views" ON product_views
  FOR INSERT WITH CHECK (user_id IS NULL OR auth.uid() = user_id);
CREATE POLICY "Staff read product_views" ON product_views
  FOR SELECT USING (public.is_staff());

CREATE POLICY "Users read own referrals" ON referrals
  FOR SELECT USING (auth.uid() = referrer_id OR auth.uid() = referred_id OR public.is_staff());

-- 3. Storage bucket RLS policies (public vs private separation)
CREATE POLICY "Public read product-images" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');
CREATE POLICY "Staff upload product-images" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'product-images' AND public.is_staff());
CREATE POLICY "Staff delete product-images" ON storage.objects
  FOR DELETE USING (bucket_id = 'product-images' AND public.is_staff());

CREATE POLICY "Public read bakery-banners" ON storage.objects
  FOR SELECT USING (bucket_id = 'bakery-banners');
CREATE POLICY "Staff upload bakery-banners" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'bakery-banners' AND public.is_staff());

-- Private profile images: owner of folder (<user_id>/...) or staff
CREATE POLICY "Users read own profile-images" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'profile-images'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_staff())
  );
CREATE POLICY "Users upload own profile-images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'profile-images'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Private custom cake reference photos: customer folder or bakery staff
CREATE POLICY "Users read own cake-references" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'cake-references'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_staff())
  );
CREATE POLICY "Users upload own cake-references" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'cake-references'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- 4. Phase 2 Requested Sample Products (idempotent upsert by slug)
INSERT INTO categories (name, slug, description, image_url, sort_order) VALUES
  ('Morning Breakfast', 'morning-breakfast', 'Hot South Indian tiffins, tea & coffee', 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80', 7),
  ('Cool Drinks & Beverages', 'beverages', 'Chai, filter coffee & refreshing coolers', 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=800&q=80', 8)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO products (category_id, name, slug, short_description, description, price, stock_qty, weight_label, is_veg, is_eggless, is_featured, image_url, tags)
SELECT c.id, p.name, p.slug, p.short_desc, p.short_desc, p.price, 40, p.weight, p.is_veg, p.is_eggless, p.featured, p.img, p.tags
FROM (VALUES
  ('morning-breakfast', 'Idly', 'idly-plate', 'Soft steamed rice cakes served with chutney & sambar.', 40, '1 plate (2 pcs)', true, true, true, 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80', ARRAY['breakfast','south-indian']),
  ('morning-breakfast', 'Masala Dosa', 'masala-dosa', 'Crisp golden crepe stuffed with spiced potato masala.', 70, '1 plate', true, true, true, 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80', ARRAY['breakfast','bestseller']),
  ('morning-breakfast', 'Poori', 'poori-bhaji', 'Fluffy fried wheat bread served with aloo curry.', 60, '1 plate (2 pcs)', true, true, false, 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=800&q=80', ARRAY['breakfast']),
  ('morning-breakfast', 'Vada', 'medu-vada', 'Crispy savory lentil doughnut with coconut chutney.', 20, '1 piece', true, true, false, 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=800&q=80', ARRAY['breakfast']),
  ('savory-snacks', 'Veg Puff', 'veg-puff', 'Flaky golden pastry filled with spiced veg masala.', 25, '1 piece', true, true, true, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80', ARRAY['snack','afternoon']),
  ('savory-snacks', 'Chicken Puff', 'chicken-puff', 'Crispy puff pastry filled with pepper chicken masala.', 35, '1 piece', false, false, false, 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80', ARRAY['snack','non-veg']),
  ('savory-snacks', 'Veg Burger', 'veg-burger', 'Crispy patty burger with fresh veggies & house sauce.', 80, '1 piece', true, true, true, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80', ARRAY['fast-food','afternoon']),
  ('savory-snacks', 'Paneer Pizza', 'paneer-pizza', 'Oven-baked crust topped with spiced paneer & mozzarella.', 149, '7 inch', true, true, true, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80', ARRAY['fast-food','bestseller']),
  ('pastries', 'Chocolate Pastry', 'chocolate-pastry', 'Soft cocoa sponge layered with rich chocolate cream.', 65, '1 slice', true, true, true, 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=800&q=80', ARRAY['evening','eggless']),
  ('signature-cakes', 'Black Forest Cake', 'black-forest-cake', 'Classic cherry & whipped cream chocolate cake.', 550, '1 kg', true, true, true, 'https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=800&q=80', ARRAY['celebration','evening']),
  ('signature-cakes', 'Red Velvet Cake', 'red-velvet-cake-1kg', 'Velvety crimson sponge with cream cheese frosting.', 750, '1 kg', true, true, true, 'https://images.unsplash.com/photo-1586788680434-30d324b2d46f?auto=format&fit=crop&w=800&q=80', ARRAY['celebration','bestseller']),
  ('savory-snacks', 'Samosa', 'samosa', 'Golden crispy triangle stuffed with spiced potato & peas.', 20, '1 piece', true, true, true, 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80', ARRAY['evening','snack']),
  ('beverages', 'Tea', 'masala-tea', 'Freshly brewed aromatic cardamom masala chai.', 15, '1 cup', true, true, false, 'https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=800&q=80', ARRAY['breakfast','evening']),
  ('beverages', 'Coffee', 'filter-coffee', 'Rich South Indian-style hot milk coffee.', 25, '1 cup', true, true, false, 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80', ARRAY['breakfast','evening']),
  ('beverages', 'Fresh Lime Soda', 'fresh-lime-soda', 'Chilled sweet & salted sparkling lime cooler.', 40, '300 ml', true, true, false, 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=800&q=80', ARRAY['evening','cooler'])
) AS p(cat_slug, name, slug, short_desc, price, weight, is_veg, is_eggless, featured, img, tags)
JOIN categories c ON c.slug = p.cat_slug
ON CONFLICT (slug) DO NOTHING;
