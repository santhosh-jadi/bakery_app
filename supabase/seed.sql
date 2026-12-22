-- ============================================================
-- SHIVAM BAKERY — Seed Data
-- Run after migrations to populate realistic bakery catalog,
-- time-based menu slots, coupons, and business settings.
-- ============================================================

-- Business Settings
INSERT INTO business_settings (key, value, description) VALUES
  ('store_profile', '{"name":"SHIVAM BAKERY","tagline":"Baked fresh daily with love & premium ingredients","phone":"+91 98765 43210","email":"hello@shivambakery.in","address":"Shop 14, Main Market, Shivam Bakery Road, New Delhi 110001","open_time":"07:00","close_time":"22:30"}', 'Store contact and operating hours'),
  ('pricing_rules', '{"tax_rate_percent":5,"delivery_fee":40,"free_delivery_threshold":499,"loyalty_points_per_100":5,"loyalty_point_value_inr":1}', 'Tax, delivery, and loyalty configuration')
ON CONFLICT (key) DO NOTHING;

-- Time-Based Menu Slots
INSERT INTO menu_slots (name, slug, description, start_time, end_time, sort_order) VALUES
  ('Morning Bake', 'morning-bake', 'Warm croissants, fresh breads, and breakfast pastries', '07:00', '11:30', 1),
  ('Afternoon Bites', 'afternoon-bites', 'Savory puffs, artisan sandwiches, and light treats', '11:30', '16:00', 2),
  ('Evening Chai Time', 'evening-chai', 'Crispy biscuits, khari, patties, and tea cakes', '16:00', '19:30', 3),
  ('Celebration & Desserts', 'desserts', 'Signature cakes, cheesecakes, brownies, and jars', '10:00', '22:30', 4)
ON CONFLICT (slug) DO NOTHING;

-- Categories
INSERT INTO categories (name, slug, description, image_url, sort_order) VALUES
  ('Signature Cakes', 'signature-cakes', 'Handcrafted layer cakes for every celebration', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80', 1),
  ('Pastries & Slices', 'pastries', 'Single-serve indulgence baked fresh every morning', 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=800&q=80', 2),
  ('Artisan Breads', 'artisan-breads', 'Sourdough, multigrain loaves, and soft pav', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80', 3),
  ('Cookies & Biscuits', 'cookies', 'Butter cookies, atta biscuits, and crisp khari', 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=800&q=80', 4),
  ('Savory Snacks', 'savory-snacks', 'Flaky veg puffs, paneer rolls, and sandwiches', 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80', 5),
  ('Brownies & Cupcakes', 'brownies-cupcakes', 'Rich fudgy brownies and frosted cupcakes', 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80', 6)
ON CONFLICT (slug) DO NOTHING;

-- Products
INSERT INTO products (category_id, name, slug, short_description, description, price, compare_at_price, cost_price, sku, stock_qty, weight_label, prep_time_mins, is_veg, is_eggless, is_featured, image_url, tags)
SELECT c.id, p.name, p.slug, p.short_description, p.description, p.price, p.compare_at_price, p.cost_price, p.sku, p.stock_qty, p.weight_label, p.prep_time_mins, p.is_veg, p.is_eggless, p.is_featured, p.image_url, p.tags
FROM (VALUES
  ('signature-cakes', 'Belgian Dark Chocolate Truffle Cake', 'belgian-dark-chocolate-truffle-cake', 'Rich 70% dark chocolate ganache over moist cocoa sponge.', 'Layered with velvety Belgian dark chocolate ganache and soft cocoa sponge. Finished with chocolate curls for an unforgettable centerpiece.', 749, 899, 360, 'SB-CAKE-001', 18, '500g', 35, true, true, true, 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80', ARRAY['bestseller','chocolate','eggless']),
  ('signature-cakes', 'Classic Red Velvet Cream Cheese Cake', 'classic-red-velvet-cake', 'Soft cocoa-kissed velvet sponge with whipped cream cheese.', 'Our signature crimson sponge frosted generously with tangy Philadelphia-style cream cheese frosting and white chocolate crumbs.', 849, 999, 410, 'SB-CAKE-002', 12, '500g', 40, true, true, true, 'https://images.unsplash.com/photo-1586788680434-30d324b2d46f?auto=format&fit=crop&w=900&q=80', ARRAY['celebration','eggless']),
  ('signature-cakes', 'Fresh Pineapple Whipped Cream Cake', 'fresh-pineapple-cake', 'Light vanilla sponge layered with caramelized pineapple.', 'A timeless Shivam Bakery favorite filled with juicy pineapple compote and cloud-light whipped cream.', 599, 699, 280, 'SB-CAKE-003', 24, '500g', 25, true, true, false, 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=900&q=80', ARRAY['classic','eggless','fresh']),
  ('signature-cakes', 'Butterscotch Crunch Caramel Cake', 'butterscotch-crunch-cake', 'Golden praline crunch folded into caramel buttercream.', 'Toasted cashew praline, silky salted caramel drizzle, and airy vanilla sponge baked to golden perfection.', 649, 749, 310, 'SB-CAKE-004', 15, '500g', 30, true, true, true, 'https://images.unsplash.com/photo-1535141192574-5d4897c12636?auto=format&fit=crop&w=900&q=80', ARRAY['bestseller','caramel']),
  ('pastries', 'Hazelnut Praline Pastry', 'hazelnut-praline-pastry', 'Crisp wafer crunch meets roasted hazelnut mousse.', 'Delicate chocolate sponge topped with silky Gianduja mousse and toasted Piedmont hazelnuts.', 149, 179, 65, 'SB-PAST-001', 32, '1 piece', 10, true, true, true, 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=80', ARRAY['hazelnut','eggless']),
  ('pastries', 'Butter Almond Croissant', 'butter-almond-croissant', 'Flaky laminated pastry filled with almond frangipane.', 'Twice-baked French-style butter croissant generously filled with almond cream and toasted flaked almonds.', 139, 160, 55, 'SB-PAST-002', 20, '1 piece', 10, true, false, true, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=900&q=80', ARRAY['morning','flaky']),
  ('artisan-breads', 'Country Sourdough Boule', 'country-sourdough-boule', '36-hour naturally fermented crusty artisan loaf.', 'Slow-fermented with wild starter for a caramelized crust, open crumb, and rich nutty flavor.', 229, 259, 90, 'SB-BRD-001', 14, '450g', 15, true, true, false, 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80', ARRAY['sourdough','morning','vegan']),
  ('artisan-breads', 'Multigrain Honey Loaf', 'multigrain-honey-loaf', 'Hearty loaf loaded with flax, oats, and sunflower seeds.', 'Baked fresh every morning with whole wheat, rolled oats, roasted seeds, and a touch of forest honey.', 129, 149, 50, 'SB-BRD-002', 28, '400g', 10, true, true, false, 'https://images.unsplash.com/photo-1586444248902-2f64eddc13df?auto=format&fit=crop&w=900&q=80', ARRAY['healthy','morning']),
  ('cookies', 'Choco-Chunk Sea Salt Cookies (Box of 6)', 'choco-chunk-cookies', 'Soft-centered brown butter cookies with dark chocolate.', 'Freshly baked cookies studded with chunky dark chocolate and finished with a whisper of flaky sea salt.', 249, 299, 105, 'SB-CK-001', 30, '240g (6 pcs)', 10, true, true, true, 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=900&q=80', ARRAY['tea-time','bestseller','eggless']),
  ('cookies', 'Desi Ghee Atta Biscuits', 'desi-ghee-atta-biscuits', 'Crisp whole-wheat bakery biscuits spiced with cardamom.', 'A nostalgic evening chai companion prepared with pure desi ghee, whole wheat flour, and green cardamom.', 189, 220, 80, 'SB-CK-002', 40, '300g', 5, true, true, false, 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=900&q=80', ARRAY['tea-time','eggless']),
  ('savory-snacks', 'Crispy Masala Veg Puff (Pack of 2)', 'crispy-masala-veg-puff', 'Golden puff pastry stuffed with spiced potato & peas.', 'Flaky bakery-style puff pastry filled with warmly spiced aloo-matar masala. Best enjoyed warm.', 89, 110, 35, 'SB-SAV-001', 50, '2 pcs', 12, true, true, true, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=900&q=80', ARRAY['tea-time','savory','snack']),
  ('brownies-cupcakes', 'Triple Chocolate Fudge Brownie', 'triple-chocolate-fudge-brownie', 'Crinkly top, gooey center with walnut crunch.', 'Indulgent dark, milk, and white chocolate fudge brownie baked in small batches for the ultimate chew.', 129, 159, 50, 'SB-BRW-001', 36, '110g', 10, true, true, true, 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=80', ARRAY['chocolate','bestseller','eggless'])
) AS p(cat_slug, name, slug, short_description, description, price, compare_at_price, cost_price, sku, stock_qty, weight_label, prep_time_mins, is_veg, is_eggless, is_featured, image_url, tags)
JOIN categories c ON c.slug = p.cat_slug
ON CONFLICT (slug) DO NOTHING;

-- Coupons
INSERT INTO coupons (code, title, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, valid_until) VALUES
  ('SHIVAM10', 'Welcome 10% Off', 'Enjoy 10% off on your first order above ₹399', 'percent', 10, 399, 150, 500, NOW() + INTERVAL '1 year'),
  ('FRESH100', 'Flat ₹100 Off', 'Save ₹100 on celebration orders above ₹799', 'fixed', 100, 799, 100, 300, NOW() + INTERVAL '1 year'),
  ('TEA50', 'Evening Chai Special', 'Flat ₹50 off on orders above ₹299', 'fixed', 50, 299, 50, 400, NOW() + INTERVAL '1 year')
ON CONFLICT (code) DO NOTHING;
