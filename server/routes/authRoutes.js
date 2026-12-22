import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { isSupabaseConfigured } from '../config/env.js';
import { supabaseAdmin, supabaseAnon } from '../config/supabase.js';
import { getDemoDb, saveDemoDb, newId, sanitizeUser, logAudit } from '../services/dataStore.js';
import { requireAuth, signDemoToken } from '../middleware/auth.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import {
  registerSchema,
  loginSchema,
  profileUpdateSchema,
  addressSchema,
} from '../validators/schemas.js';

const router = Router();

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);

    if (isSupabaseConfigured && supabaseAdmin) {
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email: body.email,
        password: body.password,
        email_confirm: true,
        user_metadata: {
          full_name: body.full_name,
          phone: body.phone || null,
          role: 'customer',
        },
      });
      if (error) throw new AppError(error.message, 400);

      const { data: sessionData, error: loginErr } = await supabaseAnon.auth.signInWithPassword({
        email: body.email,
        password: body.password,
      });
      if (loginErr) throw new AppError(loginErr.message, 400);

      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();

      return res.status(201).json({
        success: true,
        data: { token: sessionData.session.access_token, user: profile },
      });
    }

    const db = getDemoDb();
    if (db.users.some((u) => u.email.toLowerCase() === body.email)) {
      throw new AppError('An account with this email already exists', 409);
    }

    const user = {
      id: newId('user'),
      email: body.email,
      password_hash: await bcrypt.hash(body.password, 10),
      full_name: body.full_name,
      phone: body.phone || '',
      role: 'customer',
      loyalty_points: 50,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    db.users.push(user);
    db.loyalty_transactions.unshift({
      id: newId('ltx'),
      user_id: user.id,
      order_id: null,
      type: 'earn',
      points: 50,
      balance_after: 50,
      description: 'Welcome signup bonus points',
      created_at: new Date().toISOString(),
    });
    logAudit(db, {
      actor: user,
      action: 'USER_REGISTERED',
      entity_type: 'user',
      entity_id: user.id,
      ip: req.ip,
    });
    saveDemoDb();

    return res.status(201).json({
      success: true,
      data: { token: signDemoToken(user), user: sanitizeUser(user) },
    });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);

    if (isSupabaseConfigured && supabaseAnon && supabaseAdmin) {
      const { data, error } = await supabaseAnon.auth.signInWithPassword({
        email: body.email,
        password: body.password,
      });
      if (error || !data.session) throw new AppError('Invalid email or password', 401);

      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();
      if (!profile || !profile.is_active) {
        throw new AppError('Account is disabled. Please contact support.', 403);
      }

      return res.json({
        success: true,
        data: { token: data.session.access_token, user: profile },
      });
    }

    const db = getDemoDb();
    const user = db.users.find((u) => u.email.toLowerCase() === body.email);
    if (!user) throw new AppError('Invalid email or password', 401);
    if (!user.is_active) throw new AppError('Account is disabled. Please contact support.', 403);

    const match = await bcrypt.compare(body.password, user.password_hash);
    if (!match) throw new AppError('Invalid email or password', 401);

    return res.json({
      success: true,
      data: { token: signDemoToken(user), user: sanitizeUser(user) },
    });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ success: true, data: { user: req.user } });
  })
);

router.patch(
  '/profile',
  requireAuth,
  asyncHandler(async (req, res) => {
    const updates = profileUpdateSchema.parse(req.body);

    if (isSupabaseConfigured && supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('profiles')
        .update(updates)
        .eq('id', req.user.id)
        .select('*')
        .single();
      if (error) throw new AppError(error.message, 400);
      return res.json({ success: true, data: { user: data } });
    }

    const db = getDemoDb();
    const user = db.users.find((u) => u.id === req.user.id);
    if (!user) throw new AppError('User not found', 404);
    Object.assign(user, updates, { updated_at: new Date().toISOString() });
    saveDemoDb();
    return res.json({ success: true, data: { user: sanitizeUser(user) } });
  })
);

// Addresses CRUD
router.get(
  '/addresses',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (isSupabaseConfigured && supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('addresses')
        .select('*')
        .eq('user_id', req.user.id)
        .order('is_default', { ascending: false });
      if (error) throw new AppError(error.message, 400);
      return res.json({ success: true, data });
    }
    const db = getDemoDb();
    const list = db.addresses.filter((a) => a.user_id === req.user.id);
    return res.json({ success: true, data: list });
  })
);

router.post(
  '/addresses',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = addressSchema.parse(req.body);

    if (isSupabaseConfigured && supabaseAdmin) {
      if (body.is_default) {
        await supabaseAdmin
          .from('addresses')
          .update({ is_default: false })
          .eq('user_id', req.user.id);
      }
      const { data, error } = await supabaseAdmin
        .from('addresses')
        .insert({ ...body, user_id: req.user.id })
        .select('*')
        .single();
      if (error) throw new AppError(error.message, 400);
      return res.status(201).json({ success: true, data });
    }

    const db = getDemoDb();
    const userAddrs = db.addresses.filter((a) => a.user_id === req.user.id);
    const shouldBeDefault = body.is_default || userAddrs.length === 0;
    if (shouldBeDefault) {
      userAddrs.forEach((a) => {
        a.is_default = false;
      });
    }
    const address = {
      id: newId('addr'),
      user_id: req.user.id,
      ...body,
      is_default: shouldBeDefault,
      created_at: new Date().toISOString(),
    };
    db.addresses.push(address);
    saveDemoDb();
    return res.status(201).json({ success: true, data: address });
  })
);

router.delete(
  '/addresses/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (isSupabaseConfigured && supabaseAdmin) {
      const { error } = await supabaseAdmin
        .from('addresses')
        .delete()
        .eq('id', req.params.id)
        .eq('user_id', req.user.id);
      if (error) throw new AppError(error.message, 400);
      return res.json({ success: true, message: 'Address removed' });
    }

    const db = getDemoDb();
    const idx = db.addresses.findIndex(
      (a) => a.id === req.params.id && a.user_id === req.user.id
    );
    if (idx === -1) throw new AppError('Address not found', 404);
    db.addresses.splice(idx, 1);
    saveDemoDb();
    return res.json({ success: true, message: 'Address removed' });
  })
);

// ---------- PASSWORD RECOVERY (Supabase Auth) ----------
router.post(
  '/forgot-password',
  asyncHandler(async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      throw new AppError('Valid email address is required', 400);
    }

    if (isSupabaseConfigured && supabaseAnon) {
      const { error } = await supabaseAnon.auth.resetPasswordForEmail(email, {
        redirectTo: `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password`,
      });
      if (error) throw new AppError(error.message, 400);
    }

    // Always return a generic message to avoid account enumeration
    return res.json({
      success: true,
      message: isSupabaseConfigured
        ? 'If an account exists for that email, a password reset link has been sent.'
        : 'Password recovery email requires live Supabase Auth credentials in .env.',
    });
  })
);

// ---------- SIGNED UPLOAD URL (Supabase Storage) ----------
const ALLOWED_BUCKETS = ['product-images', 'bakery-banners', 'profile-images', 'cake-references'];
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

router.post(
  '/signed-upload-url',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { bucket, filename, contentType, fileSize } = req.body;
    if (!ALLOWED_BUCKETS.includes(bucket)) {
      throw new AppError('Invalid storage bucket', 400);
    }
    if (['product-images', 'bakery-banners'].includes(bucket) && !['owner', 'admin'].includes(req.user.role)) {
      throw new AppError('Only authorized bakery staff can upload catalog or banner images', 403);
    }
    if (!ALLOWED_MIME_TYPES.includes(contentType)) {
      throw new AppError('Only JPEG, PNG, and WebP images are permitted', 400);
    }
    const maxBytes = bucket === 'profile-images' ? 2 * 1024 * 1024 : 5 * 1024 * 1024;
    if (Number(fileSize) > maxBytes) {
      throw new AppError(`File exceeds size limit (${maxBytes / (1024 * 1024)} MB)`, 400);
    }

    const safeName = String(filename || 'upload.png').replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${req.user.id}/${Date.now()}-${safeName}`;

    if (!isSupabaseConfigured || !supabaseAdmin) {
      return res.status(503).json({
        success: false,
        message: 'Supabase Storage is not activated yet. Add SUPABASE_* env vars to enable signed uploads.',
        intended_path: path,
      });
    }

    const { data, error } = await supabaseAdmin.storage
      .from(bucket)
      .createSignedUploadUrl(path);
    if (error) throw new AppError(error.message, 400);

    return res.json({
      success: true,
      data: { bucket, path, signed_url: data.signedUrl, token: data.token },
    });
  })
);

export default router;
