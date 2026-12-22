# SHIVAM BAKERY — Architecture Overview

SHIVAM BAKERY is a modular full-stack platform with strict separation of concerns:

- **Client (`client/`)**: React 18, Vite, Tailwind CSS, React Router v7, Axios, Lucide React, Recharts, React Hook Form + Zod. Role-based portals (`/`, `/owner`, `/admin`, `/delivery`) are separated by layout and protected routes.
- **Server (`server/`)**: Node.js + Express REST API (`/api/v1`) with Helmet, CORS, rate limiting, Zod validation, JWT / Supabase Auth middleware, RBAC (`requireRole`), and audit logging.
- **Database (`supabase/`)**: PostgreSQL schema with normalized tables, constraints, indexes, triggers, and Row Level Security (RLS) policies.
- **Integrations (`server/services/integrations.js`)**: Clean adapters for Razorpay, Google Maps Platform, WhatsApp Business Cloud API, Email (Resend/SMTP), and QR code generation (`qrcode`). Missing credentials never fake success—they surface honest `not_activated` status flags.
- **Explicit Development Demo Mode**: When `SUPABASE_*` env vars are absent and `NODE_ENV !== 'production'`, the backend runs against a local JSON-persisted store (`server/data/demo-db.json`) so the entire business workflow can be exercised end-to-end before provisioning cloud keys.
