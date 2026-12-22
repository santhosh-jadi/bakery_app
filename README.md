# SHIVAM BAKERY — Full-Stack Bakery & Ordering Platform

A production-ready, full-stack online bakery platform built with **React + Vite + Tailwind CSS**, **Node.js + Express**, and **Supabase PostgreSQL**, supporting four distinct role portals: **Customer**, **Owner**, **Admin**, and **Delivery Personnel**.

## Quick Start (Local Development)

```bash
# 1. Install dependencies (root, server, client)
npm run install:all

# 2. Copy environment template
cp .env.example .env

# 3. Start both backend (:5000) and frontend (:5173)
npm run dev
```

When Supabase credentials are not yet set in `.env` and `DEMO_MODE=true` (development only), the backend runs with a **local persistent JSON store** (`server/data/demo-db.json`) pre-seeded with realistic Shivam Bakery products and demo accounts:

- **Customer**: `customer@shivambakery.demo` / `Bakery@123`
- **Owner**: `owner@shivambakery.demo` / `Bakery@123`
- **Admin**: `admin@shivambakery.demo` / `Bakery@123`
- **Delivery**: `delivery@shivambakery.demo` / `Bakery@123`

## Running Tests & Production Build

```bash
npm run test:server   # Supertest full order lifecycle & RBAC tests
npm run test:client   # Vitest + React Testing Library component tests
npm run build         # Vite production build (client/dist)
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Database Schema & RLS](docs/DATABASE.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Security](docs/SECURITY.md)
- [Deployment](docs/DEPLOYMENT.md)
