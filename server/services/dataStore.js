import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createInitialDemoDb } from './demoSeed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const DB_FILE = path.join(DATA_DIR, 'demo-db.json');

let memoryDb = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getDemoDb() {
  if (memoryDb) return memoryDb;
  ensureDir();
  if (process.env.NODE_ENV !== 'test' && fs.existsSync(DB_FILE)) {
    try {
      memoryDb = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
      return memoryDb;
    } catch {
      // Corrupt JSON falls back to a fresh seed
    }
  }
  memoryDb = createInitialDemoDb();
  saveDemoDb();
  return memoryDb;
}

export function resetDemoDb() {
  memoryDb = createInitialDemoDb();
  saveDemoDb();
  return memoryDb;
}

export function saveDemoDb() {
  if (process.env.NODE_ENV === 'test' || !memoryDb) return;
  ensureDir();
  fs.writeFileSync(DB_FILE, JSON.stringify(memoryDb, null, 2), 'utf-8');
}

export function newId(prefix = 'id') {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function makeSlug(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function makeOrderNumber() {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `SB-${new Date().getFullYear()}-${num}`;
}

export function makeOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash: _pw, ...safe } = user;
  return safe;
}

export function logAudit(db, { actor, action, entity_type, entity_id, metadata = {}, ip = '' }) {
  db.audit_logs.unshift({
    id: newId('aud'),
    actor_id: actor?.id || null,
    actor_role: actor?.role || null,
    actor_name: actor?.full_name || 'System',
    action,
    entity_type,
    entity_id: entity_id || null,
    metadata,
    ip_address: ip,
    created_at: new Date().toISOString(),
  });
  if (db.audit_logs.length > 500) db.audit_logs.length = 500;
}

export function recalcProductRating(db, productId) {
  const approved = db.reviews.filter((r) => r.product_id === productId && r.is_approved);
  const product = db.products.find((p) => p.id === productId);
  if (!product) return;
  product.rating_count = approved.length;
  product.rating_avg =
    approved.length > 0
      ? Number((approved.reduce((s, r) => s + Number(r.rating), 0) / approved.length).toFixed(2))
      : 0;
}
