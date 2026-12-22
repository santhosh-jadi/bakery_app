import crypto from 'crypto';
import QRCode from 'qrcode';
import { env, getIntegrationStatus } from '../config/env.js';

export async function generateOrderQrDataUrl(payload) {
  const content = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return QRCode.toDataURL(content, {
    width: 240,
    margin: 1,
    color: { dark: '#4B291C', light: '#FFF7EA' },
  });
}

export function buildMapsNavigationUrl(address) {
  if (!address) return null;
  const query =
    typeof address === 'string'
      ? address
      : [address.line1, address.line2, address.landmark, address.city, address.state, address.pincode]
          .filter(Boolean)
          .join(', ');
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    env.bakeryAddress
  )}&destination=${encodeURIComponent(query)}`;
}

export function isRazorpayConfigured() {
  return getIntegrationStatus().razorpay.configured;
}

export async function createRazorpayOrder({ amountInr, receipt, notes = {} }) {
  if (!isRazorpayConfigured()) {
    return {
      configured: false,
      message: 'Razorpay is not activated yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.',
      provider_order_id: null,
    };
  }

  const auth = Buffer.from(`${env.razorpayKeyId}:${env.razorpayKeySecret}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: Math.round(amountInr * 100),
      currency: 'INR',
      receipt,
      notes,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Razorpay order creation failed: ${errText}`);
  }
  const data = await res.json();
  return {
    configured: true,
    key_id: env.razorpayKeyId,
    provider_order_id: data.id,
    amount: data.amount,
    currency: data.currency,
  };
}

export function verifyRazorpaySignature({ orderId, paymentId, signature }) {
  if (!isRazorpayConfigured()) return false;
  const expected = crypto
    .createHmac('sha256', env.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature || ''));
  } catch {
    return false;
  }
}

export async function sendWhatsAppMessage({ to, text }) {
  const status = getIntegrationStatus().whatsapp;
  if (!status.configured) {
    return { sent: false, configured: false, reason: status.setupHint };
  }
  const res = await fetch(`${env.whatsappApiUrl}/${env.whatsappPhoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.whatsappAccessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to,
      type: 'text',
      text: { body: text },
    }),
  });
  return { sent: res.ok, configured: true, status: res.status };
}

export async function sendEmail({ to, subject, html }) {
  const status = getIntegrationStatus().email;
  if (!status.configured) {
    return { sent: false, configured: false, reason: status.setupHint };
  }
  if (env.emailProvider === 'resend') {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: env.emailFrom, to: [to], subject, html }),
    });
    return { sent: res.ok, configured: true, status: res.status };
  }
  return { sent: false, configured: false, reason: 'SMTP transport requires nodemailer configuration.' };
}
