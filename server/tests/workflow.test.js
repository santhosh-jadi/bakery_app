import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { resetDemoDb } from '../services/dataStore.js';

describe('SHIVAM BAKERY — Full Business Workflow & RBAC', () => {
  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    resetDemoDb();
  });

  it('reports health status and integration configuration honestly', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe('SHIVAM BAKERY API');
    expect(res.body.integrations).toHaveProperty('razorpay');
    expect(res.body.integrations).toHaveProperty('whatsapp');
    expect(res.body.integrations.qrCode.configured).toBe(true);
  });

  it('completes the full order lifecycle with OTP verification & inventory decrement', async () => {
    // 1. Customer registers
    const reg = await request(app).post('/api/v1/auth/register').send({
      full_name: 'Meera Joshi',
      email: 'meera.test@shivambakery.in',
      phone: '9876500001',
      password: 'Password123',
    });
    expect(reg.status).toBe(201);
    const customerToken = reg.body.data.token;

    // 2. Customer browses catalog
    const catalog = await request(app).get('/api/v1/catalog/products?eggless=true');
    expect(catalog.status).toBe(200);
    const product = catalog.body.data[0];
    const initialStock = product.stock_qty;

    // 3. Customer places COD order with coupon
    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        payment_method: 'cod',
        coupon_code: 'SHIVAM10',
        items: [{ product_id: product.id, quantity: 2 }],
        address_snapshot: {
          label: 'Home',
          recipient_name: 'Meera Joshi',
          phone: '9876500001',
          line1: '12 Bakery Lane, Model Town',
          city: 'New Delhi',
          state: 'Delhi',
          pincode: '110009',
        },
      });
    expect(orderRes.status).toBe(201);
    const order = orderRes.body.data.order;
    expect(order.delivery_otp).toMatch(/^[0-9]{6}$/);
    expect(order.qr_code_data_url).toContain('data:image/png;base64,');

    // Verify stock was decremented
    const updatedProduct = await request(app).get(`/api/v1/catalog/products/${product.slug}`);
    expect(updatedProduct.body.data.stock_qty).toBe(initialStock - 2);

    // 4. Customer is forbidden from Owner/Admin endpoints
    const forbidden = await request(app)
      .get('/api/v1/owner/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(forbidden.status).toBe(403);

    // 5. Owner logs in, accepts order, assigns delivery partner
    const ownerLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'owner@shivambakery.demo',
      password: 'Bakery@123',
    });
    const ownerToken = ownerLogin.body.data.token;

    const acceptRes = await request(app)
      .patch(`/api/v1/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'confirmed' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.status).toBe('confirmed');

    const assignRes = await request(app)
      .post('/api/v1/delivery/assignments')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ order_id: order.id, partner_id: 'user-delivery' });
    expect(assignRes.status).toBe(201);
    const assignmentId = assignRes.body.data.id;

    // 6. Delivery partner logs in, accepts, rejects bad OTP, verifies real OTP
    const deliveryLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'delivery@shivambakery.demo',
      password: 'Bakery@123',
    });
    const deliveryToken = deliveryLogin.body.data.token;

    const respondRes = await request(app)
      .patch(`/api/v1/delivery/assignments/${assignmentId}/respond`)
      .set('Authorization', `Bearer ${deliveryToken}`)
      .send({ decision: 'accept' });
    expect(respondRes.status).toBe(200);
    expect(respondRes.body.data.status).toBe('accepted');

    const badOtp = await request(app)
      .post(`/api/v1/delivery/assignments/${assignmentId}/verify-otp`)
      .set('Authorization', `Bearer ${deliveryToken}`)
      .send({ otp: '000000' });
    expect(badOtp.status).toBe(400);

    const goodOtp = await request(app)
      .post(`/api/v1/delivery/assignments/${assignmentId}/verify-otp`)
      .set('Authorization', `Bearer ${deliveryToken}`)
      .send({ otp: order.delivery_otp });
    expect(goodOtp.status).toBe(200);
    expect(goodOtp.body.data.order_status).toBe('delivered');

    // 7. Owner dashboard reflects real revenue
    const dashRes = await request(app)
      .get('/api/v1/owner/dashboard')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.metrics.delivered_orders).toBe(1);
    expect(dashRes.body.data.metrics.completed_revenue).toBe(order.total_amount);
  });

  it('rejects unconfigured or unverified Razorpay webhooks safely', async () => {
    const res = await request(app)
      .post('/api/v1/webhooks/razorpay')
      .set('x-razorpay-signature', 'invalid-sig')
      .send({ event: 'payment.captured' });
    expect([400, 503]).toContain(res.status);
    expect(res.body.success).toBe(false);
  });

  it('calculates delivery distance and enforces service area radius', async () => {
    const near = await request(app).get('/api/v1/delivery/estimate?lat=28.625&lng=77.215');
    expect(near.status).toBe(200);
    expect(near.body.data.in_service_area).toBe(true);
    expect(near.body.data.distance_km).toBeGreaterThan(0);

    const far = await request(app).get('/api/v1/delivery/estimate?lat=19.076&lng=72.877');
    expect(far.status).toBe(200);
    expect(far.body.data.in_service_area).toBe(false);
  });
});
