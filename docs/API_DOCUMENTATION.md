# SHIVAM BAKERY — REST API Documentation

Base URL: `/api/v1`

- `GET /health` — Service health, database mode, and integration activation status.
- `GET /integrations/status` — Configured vs not-activated status for Razorpay, Maps, WhatsApp, Email, QR.
- `POST /auth/register` | `POST /auth/login` | `GET /auth/me` | `PATCH /auth/profile`
- `GET /auth/addresses` | `POST /auth/addresses` | `DELETE /auth/addresses/:id`
- `GET /catalog/categories` | `POST /catalog/categories` (staff)
- `GET /catalog/menu-slots` | `PATCH /catalog/menu-slots/:id` (staff)
- `GET /catalog/products` | `GET /catalog/products/:idOrSlug` | `POST /catalog/products` (staff) | `PATCH /catalog/products/:id` (staff) | `DELETE /catalog/products/:id` (staff)
- `POST /catalog/reviews`
- `GET /wishlist` | `POST /wishlist/toggle`
- `GET /coupons/active` | `POST /coupons/validate` | `GET /coupons` (staff) | `POST /coupons` (staff)
- `POST /orders` | `GET /orders/my` | `GET /orders` (staff) | `GET /orders/:id` | `PATCH /orders/:id/status` (staff) | `POST /orders/:id/verify-payment` | `POST /orders/:id/cancel`
- `POST /custom-cakes` | `GET /custom-cakes/my` | `GET /custom-cakes` (staff) | `PATCH /custom-cakes/:id` (staff)
- `GET /loyalty/me`
- `POST /complaints` | `GET /complaints/my` | `GET /complaints` (staff) | `PATCH /complaints/:id` (staff)
- `GET /delivery/me` | `PATCH /delivery/availability` | `GET /delivery/partners` (staff) | `GET /delivery/assignments` | `POST /delivery/assignments` (staff) | `PATCH /delivery/assignments/:id/respond` | `PATCH /delivery/assignments/:id/status` | `POST /delivery/assignments/:id/verify-otp`
- `GET /owner/dashboard` | `GET /owner/customers` | `GET /owner/inventory` | `POST /owner/inventory/adjust` | `PATCH /owner/settings`
- `GET /admin/dashboard` | `GET /admin/users` | `PATCH /admin/users/:id` | `GET /admin/payments` | `GET /admin/reviews` | `PATCH /admin/reviews/:id` | `GET /admin/audit-logs`
