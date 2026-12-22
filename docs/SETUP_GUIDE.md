# SHIVAM BAKERY — Local Setup Guide

1. Install dependencies: `npm run install:all`
2. Copy `.env.example` to `.env`.
3. Choose runtime mode:
   - **Development Demo Mode** (no Supabase required yet): keep `DEMO_MODE=true`. Data persists locally in `server/data/demo-db.json`.
   - **Live Supabase Mode**: fill in `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, run all 3 files in `supabase/migrations/`, and run `supabase/seed.sql`.
4. Start both servers: `npm run dev` (Backend `:5000`, Frontend `:5173`).
