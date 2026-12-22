# SHIVAM BAKERY — Deployment Guide

## 1. Database (Supabase)
1. Create a Supabase project.
2. Run `supabase/migrations/20261222000001_initial_schema.sql` and `20261222000002_rls_policies.sql` in the SQL Editor (or via `supabase db push`).
3. Run `supabase/seed.sql` to populate initial catalog, menu slots, and coupons.

## 2. Backend (Render)
1. Connect this repository and deploy using `render.yaml` (`rootDir: server`).
2. Set `NODE_ENV=production`, `DEMO_MODE=false`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CLIENT_URL`, and any optional integration keys (`RAZORPAY_*`, `GOOGLE_MAPS_API_KEY`, `WHATSAPP_*`, `RESEND_API_KEY`).

## 3. Frontend (Vercel or Netlify)
- **Vercel**: Uses `vercel.json` automatically (`client/dist`).
- **Netlify**: Uses `netlify.toml` automatically (`client/dist`).
- Set `VITE_API_URL` to your deployed backend URL (e.g. `https://shivam-bakery-api.onrender.com/api/v1`).
