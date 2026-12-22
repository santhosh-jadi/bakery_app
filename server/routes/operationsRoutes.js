import { Router } from 'express';
import { env, getIntegrationStatus } from '../config/env.js';
import {
  getDemoDb,
  saveDemoDb,
  newId,
  sanitizeUser,
  logAudit,
} from '../services/dataStore.js';
import { buildMapsNavigationUrl } from '../services/integrations.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import {
  assignDeliverySchema,
  otpVerifySchema,
  inventoryAdjustSchema,
} from '../validators/schemas.js';

const router = Router();

// ---------- INTEGRATIONS STATUS ----------
router.get('/integrations/status', (_req, res) => {
  res.json({ success: true, data: getIntegrationStatus() });
});

// ---------- DELIVERY DISTANCE & SERVICE-AREA ESTIMATE ----------
function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

router.get(
  '/delivery/estimate',
  asyncHandler(async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw new AppError('Valid lat and lng query parameters are required', 400);
    }
    const db = getDemoDb();
    const rules = db.business_settings.pricing_rules;
    const distanceKm = Number(
      haversineKm(env.bakeryLat, env.bakeryLng, lat, lng).toFixed(2)
    );
    const inServiceArea = distanceKm <= env.maxDeliveryRadiusKm;
    const estimatedMins = Math.max(20, Math.round(18 + distanceKm * 3.5));

    res.json({
      success: true,
      data: {
        bakery_location: { lat: env.bakeryLat, lng: env.bakeryLng, address: env.bakeryAddress },
        destination: { lat, lng },
        distance_km: distanceKm,
        max_delivery_radius_km: env.maxDeliveryRadiusKm,
        in_service_area: inServiceArea,
        estimated_mins: estimatedMins,
        delivery_fee: inServiceArea ? Number(rules.delivery_fee) : null,
        google_maps_configured: getIntegrationStatus().googleMaps.configured,
      },
    });
  })
);

// ---------- DELIVERY PARTNER PERMISSION-GATED LIVE LOCATION ----------
router.patch(
  '/delivery/location',
  requireAuth,
  requireRole('delivery'),
  asyncHandler(async (req, res) => {
    const lat = Number(req.body.lat);
    const lng = Number(req.body.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      throw new AppError('Valid latitude and longitude are required', 400);
    }
    const db = getDemoDb();
    const partner = db.delivery_partners.find((dp) => dp.user_id === req.user.id);
    if (!partner) throw new AppError('Delivery profile not found', 404);
    partner.current_lat = lat;
    partner.current_lng = lng;
    partner.location_updated_at = new Date().toISOString();
    saveDemoDb();
    res.json({
      success: true,
      data: {
        current_lat: partner.current_lat,
        current_lng: partner.current_lng,
        location_updated_at: partner.location_updated_at,
      },
    });
  })
);

// ---------- DELIVERY PARTNERS & ASSIGNMENTS ----------
router.get(
  '/delivery/partners',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (_req, res) => {
    const db = getDemoDb();
    const list = db.delivery_partners.map((dp) => {
      const user = db.users.find((u) => u.id === dp.user_id);
      return {
        ...dp,
        full_name: user?.full_name || 'Delivery Partner',
        email: user?.email || '',
        phone: user?.phone || '',
      };
    });
    res.json({ success: true, data: list });
  })
);

router.get(
  '/delivery/me',
  requireAuth,
  requireRole('delivery'),
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    let partner = db.delivery_partners.find((dp) => dp.user_id === req.user.id);
    if (!partner) {
      partner = {
        id: newId('dp'),
        user_id: req.user.id,
        vehicle_type: 'Scooter',
        vehicle_number: '',
        is_available: true,
        is_verified: true,
        total_deliveries: 0,
        total_earnings: 0,
        created_at: new Date().toISOString(),
      };
      db.delivery_partners.push(partner);
      saveDemoDb();
    }
    res.json({ success: true, data: partner });
  })
);

router.patch(
  '/delivery/availability',
  requireAuth,
  requireRole('delivery'),
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    const partner = db.delivery_partners.find((dp) => dp.user_id === req.user.id);
    if (!partner) throw new AppError('Delivery profile not found', 404);
    partner.is_available = Boolean(req.body.is_available);
    saveDemoDb();
    res.json({ success: true, data: partner });
  })
);

router.get(
  '/delivery/assignments',
  requireAuth,
  requireRole('delivery', 'owner', 'admin'),
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    let list = db.delivery_assignments;
    if (req.user.role === 'delivery') {
      list = list.filter((a) => a.partner_id === req.user.id);
    }
    const hydrated = list.map((a) => {
      const order = db.orders.find((o) => o.id === a.order_id);
      const partnerUser = db.users.find((u) => u.id === a.partner_id);
      const customer = order ? db.users.find((u) => u.id === order.customer_id) : null;
      return {
        ...a,
        order_number: order?.order_number || '',
        order_total: order?.total_amount || 0,
        payment_method: order?.payment_method || '',
        payment_status: order?.payment_status || '',
        customer_name: customer?.full_name || a.drop_address_snapshot?.recipient_name || '',
        customer_phone: customer?.phone || a.drop_address_snapshot?.phone || '',
        partner_name: partnerUser?.full_name || 'Partner',
        maps_url: buildMapsNavigationUrl(a.drop_address_snapshot),
        items_count: db.order_items
          .filter((i) => i.order_id === a.order_id)
          .reduce((s, i) => s + i.quantity, 0),
      };
    });
    res.json({ success: true, data: hydrated });
  })
);

router.post(
  '/delivery/assignments',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    const body = assignDeliverySchema.parse(req.body);
    const db = getDemoDb();
    const order = db.orders.find((o) => o.id === body.order_id);
    if (!order) throw new AppError('Order not found', 404);
    const partnerUser = db.users.find(
      (u) => u.id === body.partner_id && u.role === 'delivery'
    );
    if (!partnerUser) throw new AppError('Delivery partner not found', 404);

    const existing = db.delivery_assignments.find((a) => a.order_id === order.id);
    if (existing) {
      existing.partner_id = partnerUser.id;
      existing.status = 'assigned';
      existing.rejection_reason = null;
      existing.updated_at = new Date().toISOString();
    } else {
      db.delivery_assignments.unshift({
        id: newId('da'),
        order_id: order.id,
        partner_id: partnerUser.id,
        status: 'assigned',
        pickup_address: env.bakeryAddress,
        drop_address_snapshot: order.address_snapshot,
        delivery_fee_earned:
          body.delivery_fee_earned ?? db.business_settings.pricing_rules.delivery_fee,
        accepted_at: null,
        picked_up_at: null,
        delivered_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }

    const now = new Date().toISOString();
    order.status = 'assigned';
    order.updated_at = now;
    db.order_status_history.push({
      id: newId('osh'),
      order_id: order.id,
      status: 'assigned',
      changed_by: req.user.id,
      note: `Assigned to delivery partner ${partnerUser.full_name}`,
      created_at: now,
    });
    logAudit(db, {
      actor: req.user,
      action: 'DELIVERY_ASSIGNED',
      entity_type: 'order',
      entity_id: order.id,
      metadata: { partner_id: partnerUser.id, partner_name: partnerUser.full_name },
    });
    saveDemoDb();

    const assignment = db.delivery_assignments.find((a) => a.order_id === order.id);
    res.status(201).json({ success: true, data: assignment });
  })
);

router.patch(
  '/delivery/assignments/:id/respond',
  requireAuth,
  requireRole('delivery'),
  asyncHandler(async (req, res) => {
    const { decision, reason } = req.body;
    if (!['accept', 'reject'].includes(decision)) {
      throw new AppError('decision must be accept or reject', 400);
    }
    const db = getDemoDb();
    const assignment = db.delivery_assignments.find(
      (a) => a.id === req.params.id && a.partner_id === req.user.id
    );
    if (!assignment) throw new AppError('Assignment not found', 404);
    const now = new Date().toISOString();
    const order = db.orders.find((o) => o.id === assignment.order_id);

    if (decision === 'accept') {
      assignment.status = 'accepted';
      assignment.accepted_at = now;
      if (order) {
        db.order_status_history.push({
          id: newId('osh'),
          order_id: order.id,
          status: order.status,
          changed_by: req.user.id,
          note: `Delivery partner ${req.user.full_name} accepted the assignment`,
          created_at: now,
        });
      }
    } else {
      assignment.status = 'rejected';
      assignment.rejection_reason = reason || 'Unavailable';
    }
    assignment.updated_at = now;
    saveDemoDb();
    res.json({ success: true, data: assignment });
  })
);

router.patch(
  '/delivery/assignments/:id/status',
  requireAuth,
  requireRole('delivery'),
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!['picked_up', 'out_for_delivery'].includes(status)) {
      throw new AppError('Use OTP verification endpoint to mark delivered', 400);
    }
    const db = getDemoDb();
    const assignment = db.delivery_assignments.find(
      (a) => a.id === req.params.id && a.partner_id === req.user.id
    );
    if (!assignment) throw new AppError('Assignment not found', 404);
    const now = new Date().toISOString();
    assignment.status = status;
    assignment.updated_at = now;
    if (status === 'picked_up') assignment.picked_up_at = now;

    const order = db.orders.find((o) => o.id === assignment.order_id);
    if (order) {
      order.status = 'out_for_delivery';
      order.updated_at = now;
      db.order_status_history.push({
        id: newId('osh'),
        order_id: order.id,
        status: 'out_for_delivery',
        changed_by: req.user.id,
        note:
          status === 'picked_up'
            ? 'Order picked up from Shivam Bakery'
            : 'Delivery partner is on the way',
        created_at: now,
      });
    }
    saveDemoDb();
    res.json({ success: true, data: assignment });
  })
);

router.post(
  '/delivery/assignments/:id/verify-otp',
  requireAuth,
  requireRole('delivery', 'owner', 'admin'),
  asyncHandler(async (req, res) => {
    const { otp } = otpVerifySchema.parse(req.body);
    const db = getDemoDb();
    const assignment = db.delivery_assignments.find((a) => a.id === req.params.id);
    if (!assignment) throw new AppError('Assignment not found', 404);
    if (req.user.role === 'delivery' && assignment.partner_id !== req.user.id) {
      throw new AppError('Forbidden', 403);
    }

    const order = db.orders.find((o) => o.id === assignment.order_id);
    if (!order) throw new AppError('Order not found', 404);
    if ((order.otp_attempts || 0) >= 5) {
      throw new AppError(
        'Maximum OTP attempts exceeded. Please contact bakery support to reset verification.',
        429
      );
    }
    if (order.delivery_otp !== otp) {
      order.otp_attempts = (order.otp_attempts || 0) + 1;
      saveDemoDb();
      throw new AppError(
        `Invalid delivery OTP. ${5 - order.otp_attempts} attempt(s) remaining.`,
        400
      );
    }

    const now = new Date().toISOString();
    assignment.status = 'delivered';
    assignment.delivered_at = now;
    assignment.updated_at = now;

    order.status = 'delivered';
    order.otp_verified_at = now;
    order.delivered_at = now;
    order.updated_at = now;
    if (order.payment_method === 'cod') {
      order.payment_status = 'paid';
      const payment = db.payments.find((p) => p.order_id === order.id);
      if (payment) {
        payment.status = 'paid';
        payment.verified_at = now;
      }
    }

    // Award delivery partner earnings
    const partner = db.delivery_partners.find((dp) => dp.user_id === assignment.partner_id);
    if (partner) {
      partner.total_deliveries += 1;
      partner.total_earnings = Number(
        (partner.total_earnings + assignment.delivery_fee_earned).toFixed(2)
      );
    }

    // Award loyalty points to customer
    const rules = db.business_settings.pricing_rules;
    const earnedPoints = Math.floor((order.subtotal / 100) * rules.loyalty_points_per_100);
    if (earnedPoints > 0) {
      const customer = db.users.find((u) => u.id === order.customer_id);
      if (customer) {
        customer.loyalty_points = (customer.loyalty_points || 0) + earnedPoints;
        db.loyalty_transactions.unshift({
          id: newId('ltx'),
          user_id: customer.id,
          order_id: order.id,
          type: 'earn',
          points: earnedPoints,
          balance_after: customer.loyalty_points,
          description: `Earned from delivered order ${order.order_number}`,
          created_at: now,
        });
      }
    }

    db.order_status_history.push({
      id: newId('osh'),
      order_id: order.id,
      status: 'delivered',
      changed_by: req.user.id,
      note: 'Delivery OTP verified — order completed',
      created_at: now,
    });
    logAudit(db, {
      actor: req.user,
      action: 'ORDER_DELIVERED_OTP_VERIFIED',
      entity_type: 'order',
      entity_id: order.id,
      metadata: { order_number: order.order_number },
    });
    saveDemoDb();

    res.json({
      success: true,
      message: 'OTP verified and order marked delivered!',
      data: { assignment, order_status: order.status, earned_loyalty_points: earnedPoints },
    });
  })
);

// ---------- OWNER DASHBOARD & OPERATIONS ----------
function computeAnalytics(db) {
  const nonCancelled = db.orders.filter((o) => o.status !== 'cancelled');
  const delivered = db.orders.filter((o) => o.status === 'delivered');
  const totalRevenue = Number(
    nonCancelled.reduce((s, o) => s + Number(o.total_amount), 0).toFixed(2)
  );
  const completedRevenue = Number(
    delivered.reduce((s, o) => s + Number(o.total_amount), 0).toFixed(2)
  );
  const lowStockProducts = db.products.filter((p) => p.stock_qty <= p.low_stock_threshold);

  // Status breakdown
  const statusCounts = {};
  db.orders.forEach((o) => {
    statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
  });

  // Revenue by category from actual orders
  const catRev = {};
  db.order_items.forEach((item) => {
    const order = db.orders.find((o) => o.id === item.order_id);
    if (!order || order.status === 'cancelled') return;
    const prod = db.products.find((p) => p.id === item.product_id);
    const cat = db.categories.find((c) => c.id === prod?.category_id);
    const key = cat?.name || 'Other';
    catRev[key] = Number(((catRev[key] || 0) + Number(item.total_price)).toFixed(2));
  });

  const revenueByCategory = Object.entries(catRev).map(([name, revenue]) => ({
    name,
    revenue,
  }));

  // Daily sales across the last 7 days (real records only)
  const dailyMap = {};
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dailyMap[key] = { date: key.slice(5), revenue: 0, orders: 0 };
  }
  nonCancelled.forEach((o) => {
    const key = o.created_at.slice(0, 10);
    if (dailyMap[key]) {
      dailyMap[key].revenue = Number((dailyMap[key].revenue + Number(o.total_amount)).toFixed(2));
      dailyMap[key].orders += 1;
    }
  });

  return {
    total_orders: db.orders.length,
    active_orders: db.orders.filter(
      (o) => !['delivered', 'cancelled'].includes(o.status)
    ).length,
    delivered_orders: delivered.length,
    total_revenue: totalRevenue,
    completed_revenue: completedRevenue,
    avg_order_value:
      nonCancelled.length > 0 ? Number((totalRevenue / nonCancelled.length).toFixed(2)) : 0,
    total_products: db.products.length,
    low_stock_count: lowStockProducts.length,
    low_stock_products: lowStockProducts,
    pending_cake_bookings: db.custom_cake_bookings.filter((b) => b.status === 'pending').length,
    open_complaints: db.complaints.filter((c) => ['open', 'in_progress'].includes(c.status)).length,
    customers_count: db.users.filter((u) => u.role === 'customer').length,
    delivery_partners_count: db.users.filter((u) => u.role === 'delivery').length,
    status_breakdown: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
    revenue_by_category: revenueByCategory,
    daily_sales: Object.values(dailyMap),
  };
}

router.get(
  '/owner/dashboard',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (_req, res) => {
    const db = getDemoDb();
    res.json({
      success: true,
      data: {
        metrics: computeAnalytics(db),
        settings: db.business_settings,
        integrations: getIntegrationStatus(),
      },
    });
  })
);

router.get(
  '/owner/customers',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (_req, res) => {
    const db = getDemoDb();
    const customers = db.users
      .filter((u) => u.role === 'customer')
      .map((u) => {
        const orders = db.orders.filter((o) => o.customer_id === u.id && o.status !== 'cancelled');
        return {
          ...sanitizeUser(u),
          orders_count: orders.length,
          total_spent: Number(orders.reduce((s, o) => s + o.total_amount, 0).toFixed(2)),
        };
      });
    res.json({ success: true, data: customers });
  })
);

router.get(
  '/owner/inventory',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (_req, res) => {
    const db = getDemoDb();
    res.json({
      success: true,
      data: {
        products: db.products,
        logs: db.inventory_logs.slice(0, 100),
      },
    });
  })
);

router.post(
  '/owner/inventory/adjust',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    const body = inventoryAdjustSchema.parse(req.body);
    const db = getDemoDb();
    const product = db.products.find((p) => p.id === body.product_id);
    if (!product) throw new AppError('Product not found', 404);
    const prev = product.stock_qty;
    const next = Math.max(0, prev + body.change_qty);
    product.stock_qty = next;
    product.updated_at = new Date().toISOString();

    const log = {
      id: newId('inv'),
      product_id: product.id,
      product_name: product.name,
      change_qty: body.change_qty,
      previous_qty: prev,
      new_qty: next,
      reason: body.reason,
      note: body.note || '',
      performed_by: req.user.id,
      created_at: product.updated_at,
    };
    db.inventory_logs.unshift(log);
    saveDemoDb();
    res.json({ success: true, data: { product, log } });
  })
);

router.get(
  '/settings/public',
  asyncHandler(async (_req, res) => {
    const db = getDemoDb();
    res.json({ success: true, data: db.business_settings });
  })
);

router.patch(
  '/owner/settings',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    const { store_profile, pricing_rules } = req.body;
    if (store_profile) {
      db.business_settings.store_profile = {
        ...db.business_settings.store_profile,
        ...store_profile,
      };
    }
    if (pricing_rules) {
      db.business_settings.pricing_rules = {
        ...db.business_settings.pricing_rules,
        ...pricing_rules,
      };
    }
    logAudit(db, {
      actor: req.user,
      action: 'SETTINGS_UPDATED',
      entity_type: 'business_settings',
      entity_id: 'global',
    });
    saveDemoDb();
    res.json({ success: true, data: db.business_settings });
  })
);

// ---------- ADMIN PLATFORM MANAGEMENT ----------
router.get(
  '/admin/dashboard',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const db = getDemoDb();
    res.json({
      success: true,
      data: {
        metrics: computeAnalytics(db),
        users_by_role: ['customer', 'owner', 'admin', 'delivery'].map((role) => ({
          role,
          count: db.users.filter((u) => u.role === role).length,
        })),
        integrations: getIntegrationStatus(),
        recent_audit_logs: db.audit_logs.slice(0, 15),
      },
    });
  })
);

router.get(
  '/admin/users',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    let users = db.users.map(sanitizeUser);
    if (req.query.role && req.query.role !== 'all') {
      users = users.filter((u) => u.role === req.query.role);
    }
    res.json({ success: true, data: users });
  })
);

router.patch(
  '/admin/users/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) throw new AppError('User not found', 404);
    const { is_active, role } = req.body;
    if (typeof is_active === 'boolean') user.is_active = is_active;
    if (role && ['customer', 'owner', 'admin', 'delivery'].includes(role)) user.role = role;
    logAudit(db, {
      actor: req.user,
      action: 'USER_UPDATED_BY_ADMIN',
      entity_type: 'user',
      entity_id: user.id,
      metadata: { is_active: user.is_active, role: user.role },
    });
    saveDemoDb();
    res.json({ success: true, data: sanitizeUser(user) });
  })
);

router.get(
  '/admin/payments',
  requireAuth,
  requireRole('admin', 'owner'),
  asyncHandler(async (_req, res) => {
    const db = getDemoDb();
    res.json({ success: true, data: db.payments });
  })
);

router.get(
  '/admin/reviews',
  requireAuth,
  requireRole('admin', 'owner'),
  asyncHandler(async (_req, res) => {
    const db = getDemoDb();
    const list = db.reviews.map((r) => {
      const prod = db.products.find((p) => p.id === r.product_id);
      return { ...r, product_name: prod?.name || 'Product' };
    });
    res.json({ success: true, data: list });
  })
);

router.patch(
  '/admin/reviews/:id',
  requireAuth,
  requireRole('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    const review = db.reviews.find((r) => r.id === req.params.id);
    if (!review) throw new AppError('Review not found', 404);
    if (typeof req.body.is_approved === 'boolean') review.is_approved = req.body.is_approved;
    saveDemoDb();
    res.json({ success: true, data: review });
  })
);

router.get(
  '/admin/audit-logs',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const db = getDemoDb();
    res.json({ success: true, data: db.audit_logs });
  })
);

export default router;
