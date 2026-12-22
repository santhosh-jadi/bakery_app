# SHIVAM BAKERY — Security Notes

- **Secret Isolation**: `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, `WHATSAPP_ACCESS_TOKEN`, and `RESEND_API_KEY` are strictly server-only. Only `VITE_*` variables are exposed to the browser.
- **Role-Based Access Control (RBAC)**: Every protected endpoint enforces `requireAuth` and `requireRole(...)` on the Express server, mirrored by Supabase RLS policies in PostgreSQL.
- **Input Validation**: All request bodies are validated with Zod before reaching business logic.
- **Payment Integrity**: Online payments are never simulated as successful. Server verifies Razorpay HMAC-SHA256 signatures via `crypto.timingSafeEqual`.
- **Delivery OTP**: 6-digit OTP is stripped from order responses returned to delivery personnel so they must collect it from the customer at handoff.
- **HTTP Hardening**: Helmet headers, CORS origin restrictions, and Express rate limiting are enabled.
