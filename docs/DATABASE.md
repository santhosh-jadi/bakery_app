# SHIVAM BAKERY — Database Schema

Migrations live in `supabase/migrations/`:

1. `20261222000001_initial_schema.sql` — Enums, core tables (`profiles`, `addresses`, `categories`, `menu_slots`, `products`, `product_menu_slots`, `wishlists`, `cart_items`, `coupons`, `orders`, `order_items`, `order_status_history`, `custom_cake_bookings`, `delivery_partners`, `delivery_assignments`, `payments`, `reviews`, `loyalty_transactions`, `complaints`, `inventory_logs`, `audit_logs`, `business_settings`), constraints, indexes, and triggers (`handle_new_user`, `update_product_rating`, `set_updated_at`).
2. `20261222000002_rls_policies.sql` — Row Level Security policies enforcing least-privilege access per role (`customer`, `owner`, `admin`, `delivery`).

Seed data: `supabase/seed.sql` inserts store settings, 4 time-based menu slots, 6 categories, 12 bakery products, and 3 coupons.
