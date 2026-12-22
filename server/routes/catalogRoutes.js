import { Router } from 'express';
import { isSupabaseConfigured } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';
import {
  getDemoDb,
  saveDemoDb,
  newId,
  makeSlug,
  logAudit,
  recalcProductRating,
} from '../services/dataStore.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { categorySchema, productSchema, reviewSchema } from '../validators/schemas.js';

const router = Router();

// ---------- Categories ----------
router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    if (isSupabaseConfigured && supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true });
      if (error) throw new AppError(error.message, 400);
      return res.json({ success: true, data });
    }
    const db = getDemoDb();
    const data = [...db.categories].sort((a, b) => a.sort_order - b.sort_order);
    return res.json({ success: true, data });
  })
);

router.post(
  '/categories',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    const body = categorySchema.parse(req.body);
    const slug = body.slug || makeSlug(body.name);

    if (isSupabaseConfigured && supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('categories')
        .insert({ ...body, slug })
        .select('*')
        .single();
      if (error) throw new AppError(error.message, 400);
      return res.status(201).json({ success: true, data });
    }

    const db = getDemoDb();
    if (db.categories.some((c) => c.slug === slug)) {
      throw new AppError('Category with this name/slug already exists', 409);
    }
    const cat = { id: newId('cat'), ...body, slug, created_at: new Date().toISOString() };
    db.categories.push(cat);
    logAudit(db, {
      actor: req.user,
      action: 'CATEGORY_CREATED',
      entity_type: 'category',
      entity_id: cat.id,
      metadata: { name: cat.name },
    });
    saveDemoDb();
    return res.status(201).json({ success: true, data: cat });
  })
);

router.patch(
  '/categories/:id',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    const body = categorySchema.partial().parse(req.body);

    if (isSupabaseConfigured && supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('categories')
        .update(body)
        .eq('id', req.params.id)
        .select('*')
        .single();
      if (error) throw new AppError(error.message, 400);
      return res.json({ success: true, data });
    }

    const db = getDemoDb();
    const cat = db.categories.find((c) => c.id === req.params.id);
    if (!cat) throw new AppError('Category not found', 404);
    Object.assign(cat, body);
    saveDemoDb();
    return res.json({ success: true, data: cat });
  })
);

router.delete(
  '/categories/:id',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    if (isSupabaseConfigured && supabaseAdmin) {
      const { error } = await supabaseAdmin.from('categories').delete().eq('id', req.params.id);
      if (error) throw new AppError(error.message, 400);
      return res.json({ success: true, message: 'Category deleted' });
    }
    const db = getDemoDb();
    const idx = db.categories.findIndex((c) => c.id === req.params.id);
    if (idx === -1) throw new AppError('Category not found', 404);
    db.categories.splice(idx, 1);
    saveDemoDb();
    return res.json({ success: true, message: 'Category deleted' });
  })
);

// ---------- Time-Based Menu Slots ----------
router.get(
  '/menu-slots',
  asyncHandler(async (_req, res) => {
    if (isSupabaseConfigured && supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('menu_slots')
        .select('*')
        .order('sort_order', { ascending: true });
      if (error) throw new AppError(error.message, 400);
      return res.json({ success: true, data });
    }
    const db = getDemoDb();
    return res.json({ success: true, data: db.menu_slots });
  })
);

router.patch(
  '/menu-slots/:id',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    const slot = db.menu_slots.find((s) => s.id === req.params.id);
    if (!slot) throw new AppError('Menu slot not found', 404);
    const { name, start_time, end_time, description, is_active } = req.body;
    if (name !== undefined) slot.name = name;
    if (start_time !== undefined) slot.start_time = start_time;
    if (end_time !== undefined) slot.end_time = end_time;
    if (description !== undefined) slot.description = description;
    if (typeof is_active === 'boolean') slot.is_active = is_active;
    saveDemoDb();
    return res.json({ success: true, data: slot });
  })
);

// ---------- Products ----------
router.get(
  '/products',
  asyncHandler(async (req, res) => {
    const { category, slot, search, eggless, featured, sort, includeUnavailable } = req.query;

    if (isSupabaseConfigured && supabaseAdmin) {
      let query = supabaseAdmin.from('products').select('*, categories(name, slug)');
      if (includeUnavailable !== 'true') query = query.eq('is_available', true);
      if (featured === 'true') query = query.eq('is_featured', true);
      if (eggless === 'true') query = query.eq('is_eggless', true);
      if (search) query = query.ilike('name', `%${search}%`);
      const { data, error } = await query;
      if (error) throw new AppError(error.message, 400);
      return res.json({ success: true, data });
    }

    const db = getDemoDb();
    let list = db.products.map((p) => {
      const cat = db.categories.find((c) => c.id === p.category_id);
      return {
        ...p,
        category_name: cat?.name || 'Uncategorized',
        category_slug: cat?.slug || '',
      };
    });

    if (includeUnavailable !== 'true') {
      list = list.filter((p) => p.is_available);
    }
    if (category && category !== 'all') {
      list = list.filter((p) => p.category_id === category || p.category_slug === category);
    }
    if (slot && slot !== 'all') {
      const slotObj = db.menu_slots.find((s) => s.id === slot || s.slug === slot);
      if (slotObj) {
        list = list.filter((p) => (p.menu_slot_ids || []).includes(slotObj.id));
      }
    }
    if (eggless === 'true') {
      list = list.filter((p) => p.is_eggless);
    }
    if (featured === 'true') {
      list = list.filter((p) => p.is_featured);
    }
    if (search) {
      const q = String(search).toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.short_description || '').toLowerCase().includes(q) ||
          (p.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }

    if (sort === 'price_asc') list.sort((a, b) => a.price - b.price);
    else if (sort === 'price_desc') list.sort((a, b) => b.price - a.price);
    else if (sort === 'rating') list.sort((a, b) => b.rating_avg - a.rating_avg);
    else list.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));

    return res.json({ success: true, data: list });
  })
);

router.get(
  '/products/:idOrSlug',
  asyncHandler(async (req, res) => {
    const key = req.params.idOrSlug;
    if (isSupabaseConfigured && supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('products')
        .select('*, categories(name, slug)')
        .or(`id.eq.${key},slug.eq.${key}`)
        .single();
      if (error || !data) throw new AppError('Product not found', 404);
      const { data: reviews } = await supabaseAdmin
        .from('reviews')
        .select('*, profiles(full_name)')
        .eq('product_id', data.id)
        .eq('is_approved', true)
        .order('created_at', { ascending: false });
      return res.json({ success: true, data: { ...data, reviews: reviews || [] } });
    }

    const db = getDemoDb();
    const product = db.products.find((p) => p.id === key || p.slug === key);
    if (!product) throw new AppError('Product not found', 404);
    const cat = db.categories.find((c) => c.id === product.category_id);
    const reviews = db.reviews
      .filter((r) => r.product_id === product.id && r.is_approved)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return res.json({
      success: true,
      data: {
        ...product,
        category_name: cat?.name || 'Uncategorized',
        category_slug: cat?.slug || '',
        reviews,
      },
    });
  })
);

router.post(
  '/products',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    const body = productSchema.parse(req.body);
    const slug = body.slug || `${makeSlug(body.name)}-${Date.now().toString().slice(-4)}`;

    if (isSupabaseConfigured && supabaseAdmin) {
      const { menu_slot_ids: _slots, ...productPayload } = body;
      const { data, error } = await supabaseAdmin
        .from('products')
        .insert({ ...productPayload, slug })
        .select('*')
        .single();
      if (error) throw new AppError(error.message, 400);
      return res.status(201).json({ success: true, data });
    }

    const db = getDemoDb();
    const product = {
      id: newId('prod'),
      ...body,
      slug,
      image_url:
        body.image_url ||
        'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80',
      rating_avg: 0,
      rating_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    db.products.unshift(product);
    logAudit(db, {
      actor: req.user,
      action: 'PRODUCT_CREATED',
      entity_type: 'product',
      entity_id: product.id,
      metadata: { name: product.name, price: product.price },
    });
    saveDemoDb();
    return res.status(201).json({ success: true, data: product });
  })
);

router.patch(
  '/products/:id',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    const body = productSchema.partial().parse(req.body);

    if (isSupabaseConfigured && supabaseAdmin) {
      const { menu_slot_ids: _slots, ...updates } = body;
      const { data, error } = await supabaseAdmin
        .from('products')
        .update(updates)
        .eq('id', req.params.id)
        .select('*')
        .single();
      if (error) throw new AppError(error.message, 400);
      return res.json({ success: true, data });
    }

    const db = getDemoDb();
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) throw new AppError('Product not found', 404);
    Object.assign(product, body, { updated_at: new Date().toISOString() });
    logAudit(db, {
      actor: req.user,
      action: 'PRODUCT_UPDATED',
      entity_type: 'product',
      entity_id: product.id,
      metadata: { name: product.name },
    });
    saveDemoDb();
    return res.json({ success: true, data: product });
  })
);

router.delete(
  '/products/:id',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    if (isSupabaseConfigured && supabaseAdmin) {
      const { error } = await supabaseAdmin.from('products').delete().eq('id', req.params.id);
      if (error) throw new AppError(error.message, 400);
      return res.json({ success: true, message: 'Product deleted' });
    }
    const db = getDemoDb();
    const idx = db.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) throw new AppError('Product not found', 404);
    const [removed] = db.products.splice(idx, 1);
    logAudit(db, {
      actor: req.user,
      action: 'PRODUCT_DELETED',
      entity_type: 'product',
      entity_id: removed.id,
      metadata: { name: removed.name },
    });
    saveDemoDb();
    return res.json({ success: true, message: 'Product deleted' });
  })
);

// ---------- Reviews ----------
router.get(
  '/reviews/recent',
  asyncHandler(async (_req, res) => {
    if (isSupabaseConfigured && supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('reviews')
        .select('id, rating, title, comment, created_at, profiles(full_name), products(name)')
        .eq('is_approved', true)
        .order('created_at', { ascending: false })
        .limit(6);
      if (error) throw new AppError(error.message, 400);
      return res.json({
        success: true,
        data: (data || []).map((r) => ({
          id: r.id,
          rating: r.rating,
          title: r.title,
          comment: r.comment,
          customer_name: r.profiles?.full_name || 'Verified Customer',
          product_name: r.products?.name || 'Bakery Item',
          created_at: r.created_at,
        })),
      });
    }
    const db = getDemoDb();
    const list = db.reviews
      .filter((r) => r.is_approved)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 6)
      .map((r) => {
        const prod = db.products.find((p) => p.id === r.product_id);
        return { ...r, product_name: prod?.name || 'Bakery Item' };
      });
    return res.json({ success: true, data: list });
  })
);

router.post(
  '/reviews',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = reviewSchema.parse(req.body);

    const db = getDemoDb();
    const product = db.products.find((p) => p.id === body.product_id);
    if (!product) throw new AppError('Product not found', 404);

    const hasDeliveredOrder = db.orders.some(
      (o) =>
        o.customer_id === req.user.id &&
        o.status === 'delivered' &&
        db.order_items.some((oi) => oi.order_id === o.id && oi.product_id === body.product_id)
    );

    const review = {
      id: newId('rev'),
      product_id: body.product_id,
      customer_id: req.user.id,
      customer_name: req.user.full_name,
      order_id: body.order_id || null,
      rating: body.rating,
      title: body.title || '',
      comment: body.comment || '',
      is_verified_purchase: hasDeliveredOrder,
      is_approved: true,
      created_at: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    recalcProductRating(db, body.product_id);
    saveDemoDb();
    return res.status(201).json({ success: true, data: review });
  })
);

export default router;
