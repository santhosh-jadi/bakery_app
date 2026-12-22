import jwt from 'jsonwebtoken';
import { env, isSupabaseConfigured } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';
import { getDemoDb, sanitizeUser } from '../services/dataStore.js';
import { AppError } from './errorHandler.js';

export function signDemoToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, email: user.email }, env.jwtSecret, {
    expiresIn: '7d',
  });
}

async function resolveUserFromToken(token) {
  if (!token) return null;

  if (isSupabaseConfigured && supabaseAdmin) {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) return null;
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();
    if (!profile || !profile.is_active) return null;
    return profile;
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const db = getDemoDb();
    const user = db.users.find((u) => u.id === decoded.sub && u.is_active);
    return sanitizeUser(user);
  } catch {
    return null;
  }
}

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    req.user = await resolveUserFromToken(token);
    next();
  } catch {
    req.user = null;
    next();
  }
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) return next(new AppError('Authentication required', 401));
    const user = await resolveUserFromToken(token);
    if (!user) return next(new AppError('Invalid or expired session', 401));
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) return next(new AppError('Authentication required', 401));
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(`Forbidden: requires role ${allowedRoles.join(' or ')}`, 403)
      );
    }
    next();
  };
}
