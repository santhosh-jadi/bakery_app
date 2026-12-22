# SHIVAM BAKERY — Security Checklist

- [x] Service-role keys & payment secrets kept strictly server-side
- [x] Zod validation on all backend endpoints
- [x] Helmet HTTP security headers, CORS origin restrictions, rate limiting
- [x] RBAC middleware (`requireAuth`, `requireRole`) on every protected route
- [x] Supabase RLS policies across all tables + expansion migration
- [x] Delivery OTP stripped from delivery partner API payload + max 5 attempts
- [x] Idempotency-Key support on checkout to prevent duplicate orders
- [x] Razorpay HMAC-SHA256 verification on both payment callback and raw-body webhook
- [x] React `ErrorBoundary` wrapping application root
- [ ] Configure production secrets & domain HTTPS on Render + Vercel/Netlify
- [ ] Rotate JWT secret & enable Supabase automated daily backups
