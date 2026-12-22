import crypto from 'crypto';
import { Router } from 'express';
import { env } from '../config/env.js';
import { getDemoDb, saveDemoDb, newId } from '../services/dataStore.js';
import { generateOrderQrDataUrl } from '../services/integrations.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';

const router = Router();

// ---------- PERMANENT SHIVAM BAKERY MENU QR ----------
router.get(
  '/menu-qr',
  asyncHandler(async (_req, res) => {
    const menuUrl = `${env.clientUrl.replace(/\/$/, '')}/menu`;
    const qr_data_url = await generateOrderQrDataUrl(menuUrl);
    res.json({
      success: true,
      data: {
        menu_url: menuUrl,
        qr_data_url,
        label: 'SHIVAM BAKERY — Digital Menu',
      },
    });
  })
);

// ---------- IN-APP NOTIFICATIONS ----------
router.get(
  '/notifications',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    db.notifications = db.notifications || [];
    const list = db.notifications
      .filter((n) => n.user_id === req.user.id)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 50);
    res.json({
      success: true,
      data: list,
      unread_count: list.filter((n) => !n.is_read).length,
    });
  })
);

router.patch(
  '/notifications/:id/read',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDemoDb();
    db.notifications = db.notifications || [];
    const note = db.notifications.find(
      (n) => n.id === req.params.id && n.user_id === req.user.id
    );
    if (!note) throw new AppError('Notification not found', 404);
    note.is_read = true;
    saveDemoDb();
    res.json({ success: true, data: note });
  })
);

// ---------- OWNER CSV REPORT EXPORT ----------
router.get(
  '/owner/reports/orders.csv',
  requireAuth,
  requireRole('owner', 'admin'),
  asyncHandler(async (_req, res) => {
    const db = getDemoDb();
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Order Number',
      'Status',
      'Payment Method',
      'Payment Status',
      'Subtotal (INR)',
      'Discount (INR)',
      'Tax (INR)',
      'Delivery Fee (INR)',
      'Total (INR)',
      'Created At',
    ];
    const rows = db.orders.map((o) =>
      [
        o.order_number,
        o.status,
        o.payment_method,
        o.payment_status,
        o.subtotal,
        o.discount_amount,
        o.tax_amount,
        o.delivery_fee,
        o.total_amount,
        o.created_at,
      ]
        .map(escapeCsv)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="shivam-bakery-orders.csv"');
    res.send(csv);
  })
);

// ---------- RAZORPAY WEBHOOK (HMAC VERIFIED) ----------
router.post(
  '/webhooks/razorpay',
  asyncHandler(async (req, res) => {
    if (!env.razorpayWebhookSecret) {
      return res.status(503).json({
        success: false,
        message: 'RAZORPAY_WEBHOOK_SECRET is not configured.',
      });
    }
    const signature = req.headers['x-razorpay-signature'] || '';
    const rawBody = req.rawBody ? req.rawBody : JSON.stringify(req.body);
    const expected = crypto
      .createHmac('sha256', env.razorpayWebhookSecret)
      .update(rawBody)
      .digest('hex');

    let valid = false;
    try {
      valid = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
    } catch {
      valid = false;
    }
    if (!valid) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
    }

    const db = getDemoDb();
    db.processed_webhooks = db.processed_webhooks || [];
    const eventId = req.headers['x-razorpay-event-id'] || req.body?.payload?.payment?.entity?.id;
    if (eventId && db.processed_webhooks.includes(eventId)) {
      return res.json({ success: true, deduplicated: true });
    }

    const event = req.body?.event;
    const entity = req.body?.payload?.payment?.entity;
    if (event === 'payment.captured' && entity?.order_id) {
      const order = db.orders.find((o) => o.razorpay_order_id === entity.order_id);
      if (order) {
        order.payment_status = 'paid';
        order.razorpay_payment_id = entity.id;
        order.status = order.status === 'pending' ? 'confirmed' : order.status;
        order.updated_at = new Date().toISOString();
        db.notifications = db.notifications || [];
        db.notifications.unshift({
          id: newId('ntf'),
          user_id: order.customer_id,
          title: 'Payment Confirmed',
          message: `Payment received for order ${order.order_number}.`,
          type: 'payment',
          is_read: false,
          created_at: new Date().toISOString(),
        });
      }
    }
    if (eventId) db.processed_webhooks.push(eventId);
    saveDemoDb();
    res.json({ success: true, received: true });
  })
);

export default router;
