import { Router } from 'express';
import {
  getDemoDb,
  saveDemoDb,
  newId,
  makeOrderNumber,
  makeOtp,
  logAudit,
} from '../services/dataStore.js';
import {
  generateOrderQrDataUrl,
  createRazorpayOrder,
  verifyRazorpaySignature,
  buildMapsNavigationUrl,
  isRazorpayConfigured,
} from '../services/integrations.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import {
  cartItemSchema,
  couponSchema,
  checkoutSchema,
  orderStatusSchema,
  customCakeSchema,
  complaintSchema,
} from '../validators/schemas.js';

const router = Router();

// ---------- WISHLIST ----------
router.get(
  '/wishlist',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    const ids = db.wishlists
      .filter((w) => w.user_id === req.user.id)
      .map((w) => w.product_id);
    const items = db.products.filter((p) => ids.includes(p.id));
    res.json({ success: true, data: items });
  })
);

router.post(
  '/wishlist/toggle',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { product_id } = req.body;
    if (!product_id) throw new AppError('product_id is required', 400);
    const db = getDemoDb();
    const idx = db.wishlists.findIndex(
      (w) => w.user_id === req.user.id && w.product_id === product_id
    );
    let saved = false;
    if (idx >= 0) {
      db.wishlists.splice(idx, 1);
    } else {
      db.wishlists.push({
        id: newId('wl'),
        user_id: req.user.id,
        product_id,
        created_at: new Date().toISOString(),
      });
      saved = true;
    }
    saveDemoDb();
    res.json({ success: true, data: { product_id, saved } });
  })
);

// ---------- COUPONS ----------
router.get(
  '/coupons/active',
  asyncHandler(async (_req, res) => {
    const db = getDemoDb();
    res.json({ success: true, data: db.coupons.filter((c) => c.is_active) });
  })
);

router.get(
  '/coupons',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (_req, res) => {
    const db = getDemoDb();
    res.json({ success: true, data: db.coupons });
  })
);

router.post(
  '/coupons',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    const body = couponSchema.parse(req.body);
    const db = getDemoDb();
    if (db.coupons.some((c) => c.code === body.code)) {
      throw new AppError('Coupon code already exists', 409);
    }
    const coupon = {
      id: newId('cpn'),
      ...body,
      used_count: 0,
      created_at: new Date().toISOString(),
    };
    db.coupons.unshift(coupon);
    logAudit(db, {
      actor: req.user,
      action: 'COUPON_CREATED',
      entity_type: 'coupon',
      entity_id: coupon.id,
      metadata: { code: coupon.code },
    });
    saveDemoDb();
    res.status(201).json({ success: true, data: coupon });
  })
);

router.patch(
  '/coupons/:id',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    const body = couponSchema.partial().parse(req.body);
    const db = getDemoDb();
    const coupon = db.coupons.find((c) => c.id === req.params.id);
    if (!coupon) throw new AppError('Coupon not found', 404);
    Object.assign(coupon, body);
    saveDemoDb();
    res.json({ success: true, data: coupon });
  })
);

router.post(
  '/coupons/validate',
  asyncHandler(async (req, res) => {
    const code = String(req.body.code || '').trim().toUpperCase();
    const subtotal = Number(req.body.subtotal || 0);
    const db = getDemoDb();
    const coupon = db.coupons.find((c) => c.code === code && c.is_active);
    if (!coupon) throw new AppError('Invalid or expired coupon code', 404);
    if (coupon.valid_until && new Date(coupon.valid_until) < new Date()) {
      throw new AppError('This coupon has expired', 400);
    }
    if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) {
      throw new AppError('This coupon has reached its usage limit', 400);
    }
    if (subtotal < coupon.min_order_amount) {
      throw new AppError(`Minimum order amount is ₹${coupon.min_order_amount}`, 400);
    }
    let discount =
      coupon.discount_type === 'percent'
        ? (subtotal * coupon.discount_value) / 100
        : coupon.discount_value;
    if (coupon.max_discount_amount) discount = Math.min(discount, coupon.max_discount_amount);
    discount = Number(discount.toFixed(2));
    res.json({ success: true, data: { coupon, discount_amount: discount } });
  })
);

// ---------- SERVER CART ----------
function getEnrichedCart(db, userId) {
  const rows = db.cart_items.filter((c) => c.user_id === userId);
  return rows
    .map((row) => {
      const product = db.products.find((p) => p.id === row.product_id);
      if (!product) return null;
      return { ...row, product, line_total: Number((product.price * row.quantity).toFixed(2)) };
    })
    .filter(Boolean);
}

router.get(
  '/cart',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    res.json({ success: true, data: getEnrichedCart(db, req.user.id) });
  })
);

router.post(
  '/cart',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = cartItemSchema.parse(req.body);
    const db = getDemoDb();
    const product = db.products.find((p) => p.id === body.product_id && p.is_available);
    if (!product) throw new AppError('Product not available', 404);
    const existing = db.cart_items.find(
      (c) => c.user_id === req.user.id && c.product_id === body.product_id
    );
    if (existing) {
      existing.quantity = Math.min(50, existing.quantity + body.quantity);
      if (body.notes) existing.notes = body.notes;
    } else {
      db.cart_items.push({
        id: newId('ci'),
        user_id: req.user.id,
        product_id: body.product_id,
        quantity: body.quantity,
        notes: body.notes || '',
      });
    }
    saveDemoDb();
    res.status(201).json({ success: true, data: getEnrichedCart(db, req.user.id) });
  })
);

router.delete(
  '/cart/:productId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    db.cart_items = db.cart_items.filter(
      (c) => !(c.user_id === req.user.id && c.product_id === req.params.productId)
    );
    saveDemoDb();
    res.json({ success: true, data: getEnrichedCart(db, req.user.id) });
  })
);

// ---------- ORDERS & CHECKOUT ----------
function hydrateOrder(db, order) {
  const items = db.order_items.filter((i) => i.order_id === order.id);
  const history = db.order_status_history
    .filter((h) => h.order_id === order.id)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const assignment = db.delivery_assignments.find((a) => a.order_id === order.id) || null;
  const partnerUser = assignment
    ? db.users.find((u) => u.id === assignment.partner_id)
    : null;
  const customer = db.users.find((u) => u.id === order.customer_id);
  return {
    ...order,
    customer_name: customer?.full_name || 'Customer',
    customer_phone: customer?.phone || order.address_snapshot?.phone || '',
    items,
    history,
    delivery_assignment: assignment
      ? {
          ...assignment,
          partner_name: partnerUser?.full_name || 'Delivery Partner',
          partner_phone: partnerUser?.phone || '',
          maps_url: buildMapsNavigationUrl(order.address_snapshot),
        }
      : null,
  };
}

router.post(
  '/orders',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = checkoutSchema.parse(req.body);
    const db = getDemoDb();
    const idempotencyKey = req.headers['idempotency-key'];
    if (idempotencyKey) {
      const existingOrder = db.orders.find(
        (o) => o.customer_id === req.user.id && o.idempotency_key === idempotencyKey
      );
      if (existingOrder) {
        return res.status(200).json({
          success: true,
          deduplicated: true,
          data: {
            order: hydrateOrder(db, existingOrder),
            payment: {
              method: existingOrder.payment_method,
              razorpay_configured: isRazorpayConfigured(),
            },
          },
        });
      }
    }
    const rules = db.business_settings.pricing_rules;

    // Resolve address (store pickup does not require a customer street address)
    let addressSnapshot = body.address_snapshot || null;
    if (body.fulfillment_type === 'pickup') {
      addressSnapshot = {
        label: 'Store Pickup',
        recipient_name: req.user.full_name,
        phone: req.user.phone || '0000000000',
        line1: 'SHIVAM BAKERY — Shop 14, Main Market',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110001',
      };
    } else if (!addressSnapshot && body.address_id) {
      addressSnapshot = db.addresses.find(
        (a) => a.id === body.address_id && a.user_id === req.user.id
      );
    }
    if (!addressSnapshot) {
      throw new AppError('A valid delivery address is required', 400);
    }

    // Resolve line items from request or server cart
    const rawItems =
      body.items && body.items.length > 0
        ? body.items
        : db.cart_items
            .filter((c) => c.user_id === req.user.id)
            .map((c) => ({ product_id: c.product_id, quantity: c.quantity, notes: c.notes }));

    if (!rawItems.length) {
      throw new AppError('Your cart is empty', 400);
    }

    let subtotal = 0;
    const preparedItems = rawItems.map((item) => {
      const product = db.products.find((p) => p.id === item.product_id);
      if (!product || !product.is_available) {
        throw new AppError(`Product unavailable: ${item.product_id}`, 400);
      }
      if (product.stock_qty < item.quantity) {
        throw new AppError(
          `Insufficient stock for ${product.name} (only ${product.stock_qty} left)`,
          400
        );
      }
      const lineTotal = Number((product.price * item.quantity).toFixed(2));
      subtotal += lineTotal;
      return { product, quantity: item.quantity, notes: item.notes || '', lineTotal };
    });

    // Coupon calculation
    let discountAmount = 0;
    let appliedCoupon = null;
    if (body.coupon_code) {
      const code = body.coupon_code.toUpperCase();
      appliedCoupon = db.coupons.find((c) => c.code === code && c.is_active);
      if (!appliedCoupon) throw new AppError('Invalid coupon code', 400);
      if (subtotal < appliedCoupon.min_order_amount) {
        throw new AppError(
          `Coupon ${code} requires a minimum order of ₹${appliedCoupon.min_order_amount}`,
          400
        );
      }
      discountAmount =
        appliedCoupon.discount_type === 'percent'
          ? (subtotal * appliedCoupon.discount_value) / 100
          : appliedCoupon.discount_value;
      if (appliedCoupon.max_discount_amount) {
        discountAmount = Math.min(discountAmount, appliedCoupon.max_discount_amount);
      }
      discountAmount = Number(discountAmount.toFixed(2));
    }

    // Loyalty redemption
    const userRecord = db.users.find((u) => u.id === req.user.id);
    const maxRedeemable = Math.min(
      userRecord.loyalty_points || 0,
      Math.floor((subtotal - discountAmount) * 0.5)
    );
    const loyaltyPointsUsed = Math.min(body.loyalty_points_to_redeem || 0, maxRedeemable);
    const loyaltyDiscount = Number(
      (loyaltyPointsUsed * rules.loyalty_point_value_inr).toFixed(2)
    );

    const taxable = Math.max(0, subtotal - discountAmount - loyaltyDiscount);
    const taxAmount = Number(((taxable * rules.tax_rate_percent) / 100).toFixed(2));
    const deliveryFee =
      body.fulfillment_type === 'pickup' || subtotal >= rules.free_delivery_threshold
        ? 0
        : Number(rules.delivery_fee);
    const totalAmount = Number((taxable + taxAmount + deliveryFee).toFixed(2));

    const orderId = newId('ord');
    const orderNumber = makeOrderNumber();
    const deliveryOtp = makeOtp();
    const qrPayload = JSON.stringify({ orderNumber, orderId, bakery: 'SHIVAM BAKERY' });
    const qrCodeDataUrl = await generateOrderQrDataUrl(qrPayload);

    // Online payment uses real Razorpay if configured; otherwise clearly flags pending activation
    let razorpayOrder = null;
    if (body.payment_method === 'online') {
      razorpayOrder = await createRazorpayOrder({
        amountInr: totalAmount,
        receipt: orderNumber,
        notes: { order_id: orderId, customer_id: req.user.id },
      });
    }

    const now = new Date().toISOString();
    const order = {
      id: orderId,
      order_number: orderNumber,
      customer_id: req.user.id,
      fulfillment_type: body.fulfillment_type,
      idempotency_key: idempotencyKey || null,
      status: 'pending',
      payment_method: body.payment_method,
      payment_status: 'pending',
      subtotal: Number(subtotal.toFixed(2)),
      discount_amount: discountAmount,
      loyalty_points_used: loyaltyPointsUsed,
      loyalty_discount: loyaltyDiscount,
      tax_amount: taxAmount,
      delivery_fee: deliveryFee,
      total_amount: totalAmount,
      coupon_code: appliedCoupon?.code || null,
      address_snapshot: addressSnapshot,
      notes: body.notes || '',
      delivery_otp: deliveryOtp,
      otp_verified_at: null,
      qr_code_payload: qrPayload,
      qr_code_data_url: qrCodeDataUrl,
      razorpay_order_id: razorpayOrder?.provider_order_id || null,
      razorpay_payment_id: null,
      estimated_delivery_at: new Date(Date.now() + 45 * 60 * 1000).toISOString(),
      created_at: now,
      updated_at: now,
    };

    db.orders.unshift(order);

    // Persist items & decrement stock with inventory logs
    for (const row of preparedItems) {
      db.order_items.push({
        id: newId('oi'),
        order_id: orderId,
        product_id: row.product.id,
        product_name: row.product.name,
        product_image: row.product.image_url,
        unit_price: row.product.price,
        quantity: row.quantity,
        total_price: row.lineTotal,
        notes: row.notes,
      });
      const prevQty = row.product.stock_qty;
      row.product.stock_qty = Math.max(0, prevQty - row.quantity);
      db.inventory_logs.unshift({
        id: newId('inv'),
        product_id: row.product.id,
        product_name: row.product.name,
        change_qty: -row.quantity,
        previous_qty: prevQty,
        new_qty: row.product.stock_qty,
        reason: `Order placed (${orderNumber})`,
        performed_by: req.user.id,
        created_at: now,
      });
    }

    if (appliedCoupon) appliedCoupon.used_count += 1;

    if (loyaltyPointsUsed > 0) {
      userRecord.loyalty_points -= loyaltyPointsUsed;
      db.loyalty_transactions.unshift({
        id: newId('ltx'),
        user_id: userRecord.id,
        order_id: orderId,
        type: 'redeem',
        points: -loyaltyPointsUsed,
        balance_after: userRecord.loyalty_points,
        description: `Redeemed on order ${orderNumber}`,
        created_at: now,
      });
    }

    db.order_status_history.push({
      id: newId('osh'),
      order_id: orderId,
      status: 'pending',
      changed_by: req.user.id,
      note:
        body.payment_method === 'cod'
          ? 'Order placed with Cash on Delivery'
          : razorpayOrder?.configured
            ? 'Order created, awaiting Razorpay payment confirmation'
            : 'Order placed (Razorpay not yet activated — payment remains pending)',
      created_at: now,
    });

    db.payments.unshift({
      id: newId('pay'),
      order_id: orderId,
      order_number: orderNumber,
      customer_id: req.user.id,
      provider: body.payment_method === 'online' ? 'razorpay' : 'cod',
      provider_order_id: razorpayOrder?.provider_order_id || null,
      provider_payment_id: null,
      amount: totalAmount,
      currency: 'INR',
      status: 'pending',
      created_at: now,
    });

    // Clear server cart
    db.cart_items = db.cart_items.filter((c) => c.user_id !== req.user.id);

    // Notify owners about new order & any low-stock items
    db.notifications = db.notifications || [];
    const owners = db.users.filter((u) => u.role === 'owner' || u.role === 'admin');
    owners.forEach((owner) => {
      db.notifications.unshift({
        id: newId('ntf'),
        user_id: owner.id,
        title: `New Order ${orderNumber}`,
        message: `${req.user.full_name} placed a ${body.payment_method.toUpperCase()} order for ₹${totalAmount}.`,
        type: 'new_order',
        is_read: false,
        created_at: now,
      });
    });
    preparedItems.forEach((row) => {
      if (row.product.stock_qty <= row.product.low_stock_threshold) {
        owners.forEach((owner) => {
          db.notifications.unshift({
            id: newId('ntf'),
            user_id: owner.id,
            title: 'Low Stock Alert',
            message: `${row.product.name} is low on stock (${row.product.stock_qty} remaining).`,
            type: 'low_stock',
            is_read: false,
            created_at: now,
          });
        });
      }
    });

    logAudit(db, {
      actor: req.user,
      action: 'ORDER_PLACED',
      entity_type: 'order',
      entity_id: orderId,
      metadata: { order_number: orderNumber, total_amount: totalAmount, payment_method: body.payment_method },
    });
    saveDemoDb();

    return res.status(201).json({
      success: true,
      data: {
        order: hydrateOrder(db, order),
        payment: {
          method: body.payment_method,
          razorpay_configured: isRazorpayConfigured(),
          razorpay_order: razorpayOrder,
        },
      },
    });
  })
);

router.post(
  '/orders/:id/verify-payment',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const db = getDemoDb();
    const order = db.orders.find((o) => o.id === req.params.id && o.customer_id === req.user.id);
    if (!order) throw new AppError('Order not found', 404);

    if (!isRazorpayConfigured()) {
      throw new AppError(
        'Razorpay credentials are not configured on the server. Payment cannot be verified.',
        503
      );
    }
    const valid = verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });
    if (!valid) throw new AppError('Payment signature verification failed', 400);

    order.payment_status = 'paid';
    order.razorpay_payment_id = razorpay_payment_id;
    order.status = 'confirmed';
    order.updated_at = new Date().toISOString();

    const pay = db.payments.find((p) => p.order_id === order.id);
    if (pay) {
      pay.status = 'paid';
      pay.provider_payment_id = razorpay_payment_id;
      pay.verified_at = order.updated_at;
    }

    db.order_status_history.push({
      id: newId('osh'),
      order_id: order.id,
      status: 'confirmed',
      changed_by: req.user.id,
      note: 'Online payment verified via Razorpay',
      created_at: order.updated_at,
    });
    saveDemoDb();
    res.json({ success: true, data: hydrateOrder(db, order) });
  })
);

router.get(
  '/orders/my',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    const orders = db.orders
      .filter((o) => o.customer_id === req.user.id)
      .map((o) => hydrateOrder(db, o));
    res.json({ success: true, data: orders });
  })
);

router.get(
  '/orders',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    const { status } = req.query;
    let list = db.orders;
    if (status && status !== 'all') list = list.filter((o) => o.status === status);
    res.json({ success: true, data: list.map((o) => hydrateOrder(db, o)) });
  })
);

router.get(
  '/orders/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    const order = db.orders.find((o) => o.id === req.params.id || o.order_number === req.params.id);
    if (!order) throw new AppError('Order not found', 404);
    const assignment = db.delivery_assignments.find((a) => a.order_id === order.id);
    const allowed =
      order.customer_id === req.user.id ||
      ['owner', 'admin'].includes(req.user.role) ||
      assignment?.partner_id === req.user.id;
    if (!allowed) throw new AppError('Forbidden', 403);
    const hydrated = hydrateOrder(db, order);
    // Hide OTP from delivery partner so they must collect it from customer
    if (req.user.role === 'delivery') {
      delete hydrated.delivery_otp;
    }
    res.json({ success: true, data: hydrated });
  })
);

router.patch(
  '/orders/:id/status',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    const body = orderStatusSchema.parse(req.body);
    const db = getDemoDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) throw new AppError('Order not found', 404);
    const now = new Date().toISOString();
    order.status = body.status;
    order.updated_at = now;
    if (body.status === 'confirmed') order.accepted_at = now;
    if (body.status === 'ready_for_pickup') order.prepared_at = now;
    if (body.status === 'delivered') {
      order.delivered_at = now;
      if (order.payment_method === 'cod') order.payment_status = 'paid';
    }
    if (body.status === 'cancelled') order.cancelled_at = now;
    if (body.status === 'refunded') {
      order.payment_status = 'refunded';
      const pay = db.payments.find((p) => p.order_id === order.id);
      if (pay) pay.status = 'refunded';
    }
    db.order_status_history.push({
      id: newId('osh'),
      order_id: order.id,
      status: body.status,
      changed_by: req.user.id,
      note: body.note || `Order marked as ${body.status.replace(/_/g, ' ')}`,
      created_at: now,
    });
    db.notifications = db.notifications || [];
    db.notifications.unshift({
      id: newId('ntf'),
      user_id: order.customer_id,
      title: `Order ${order.order_number} Updated`,
      message: `Your order status is now: ${body.status.replace(/_/g, ' ')}.`,
      type: 'order_status',
      is_read: false,
      created_at: now,
    });
    logAudit(db, {
      actor: req.user,
      action: 'ORDER_STATUS_UPDATED',
      entity_type: 'order',
      entity_id: order.id,
      metadata: { order_number: order.order_number, status: body.status },
    });
    saveDemoDb();
    res.json({ success: true, data: hydrateOrder(db, order) });
  })
);

router.post(
  '/orders/:id/cancel',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) throw new AppError('Order not found', 404);
    if (order.customer_id !== req.user.id && !['owner', 'admin'].includes(req.user.role)) {
      throw new AppError('Forbidden', 403);
    }
    if (!['pending', 'confirmed'].includes(order.status)) {
      throw new AppError('Order can no longer be cancelled once preparation starts', 400);
    }
    const now = new Date().toISOString();
    order.status = 'cancelled';
    order.cancelled_at = now;
    order.cancellation_reason = req.body.reason || 'Cancelled by user';
    db.order_status_history.push({
      id: newId('osh'),
      order_id: order.id,
      status: 'cancelled',
      changed_by: req.user.id,
      note: order.cancellation_reason,
      created_at: now,
    });
    // Restock items
    const items = db.order_items.filter((i) => i.order_id === order.id);
    items.forEach((item) => {
      const p = db.products.find((pr) => pr.id === item.product_id);
      if (p) {
        const prev = p.stock_qty;
        p.stock_qty += item.quantity;
        db.inventory_logs.unshift({
          id: newId('inv'),
          product_id: p.id,
          product_name: p.name,
          change_qty: item.quantity,
          previous_qty: prev,
          new_qty: p.stock_qty,
          reason: `Order cancelled (${order.order_number})`,
          performed_by: req.user.id,
          created_at: now,
        });
      }
    });
    saveDemoDb();
    res.json({ success: true, data: hydrateOrder(db, order) });
  })
);

// ---------- CUSTOM CAKE BOOKINGS ----------
router.post(
  '/custom-cakes',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = customCakeSchema.parse(req.body);
    const db = getDemoDb();
    const estimated = Math.round(body.weight_kg * 950 + (body.tiers - 1) * 450);
    const booking = {
      id: newId('ckb'),
      booking_number: `CK-${Math.floor(10000 + Math.random() * 90000)}`,
      customer_id: req.user.id,
      customer_name: req.user.full_name,
      customer_phone: req.user.phone || '',
      ...body,
      estimated_price: estimated,
      status: 'pending',
      owner_notes: '',
      created_at: new Date().toISOString(),
    };
    db.custom_cake_bookings.unshift(booking);
    logAudit(db, {
      actor: req.user,
      action: 'CUSTOM_CAKE_BOOKED',
      entity_type: 'custom_cake_booking',
      entity_id: booking.id,
      metadata: { flavor: booking.flavor, weight_kg: booking.weight_kg },
    });
    saveDemoDb();
    res.status(201).json({ success: true, data: booking });
  })
);

router.get(
  '/custom-cakes/my',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    res.json({
      success: true,
      data: db.custom_cake_bookings.filter((b) => b.customer_id === req.user.id),
    });
  })
);

router.get(
  '/custom-cakes',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (_req, res) => {
    const db = getDemoDb();
    res.json({ success: true, data: db.custom_cake_bookings });
  })
);

router.patch(
  '/custom-cakes/:id',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    const booking = db.custom_cake_bookings.find((b) => b.id === req.params.id);
    if (!booking) throw new AppError('Cake booking not found', 404);
    const { status, estimated_price, owner_notes } = req.body;
    if (status) booking.status = status;
    if (estimated_price !== undefined) booking.estimated_price = Number(estimated_price);
    if (owner_notes !== undefined) booking.owner_notes = owner_notes;
    saveDemoDb();
    res.json({ success: true, data: booking });
  })
);

// ---------- LOYALTY ----------
router.get(
  '/loyalty/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    const user = db.users.find((u) => u.id === req.user.id);
    const transactions = db.loyalty_transactions.filter((t) => t.user_id === req.user.id);
    res.json({
      success: true,
      data: {
        points_balance: user?.loyalty_points || 0,
        point_value_inr: db.business_settings.pricing_rules.loyalty_point_value_inr,
        transactions,
      },
    });
  })
);

// ---------- COMPLAINTS ----------
router.post(
  '/complaints',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = complaintSchema.parse(req.body);
    const db = getDemoDb();
    const complaint = {
      id: newId('cmp'),
      ticket_number: `TKT-${Math.floor(10000 + Math.random() * 90000)}`,
      user_id: req.user.id,
      user_name: req.user.full_name,
      ...body,
      status: 'open',
      resolution_note: '',
      created_at: new Date().toISOString(),
    };
    db.complaints.unshift(complaint);
    saveDemoDb();
    res.status(201).json({ success: true, data: complaint });
  })
);

router.get(
  '/complaints/my',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    res.json({
      success: true,
      data: db.complaints.filter((c) => c.user_id === req.user.id),
    });
  })
);

router.get(
  '/complaints',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (_req, res) => {
    const db = getDemoDb();
    res.json({ success: true, data: db.complaints });
  })
);

router.patch(
  '/complaints/:id',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    const complaint = db.complaints.find((c) => c.id === req.params.id);
    if (!complaint) throw new AppError('Complaint not found', 404);
    const { status, resolution_note } = req.body;
    if (status) complaint.status = status;
    if (resolution_note !== undefined) complaint.resolution_note = resolution_note;
    complaint.resolved_by = req.user.id;
    saveDemoDb();
    res.json({ success: true, data: complaint });
  })
);

export default router;
