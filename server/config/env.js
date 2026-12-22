import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const isNonEmpty = (val) => typeof val === 'string' && val.trim().length > 0 && !val.includes('your-');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  jwtSecret: process.env.JWT_SECRET || 'shivam-bakery-dev-only-secret-change-in-production',
  demoModeRequested: process.env.DEMO_MODE === 'true',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
  bakeryLat: Number(process.env.BAKERY_LAT) || 28.6139,
  bakeryLng: Number(process.env.BAKERY_LNG) || 77.209,
  bakeryAddress:
    process.env.BAKERY_ADDRESS || 'Shop 14, Main Market, Shivam Bakery Road, New Delhi 110001',
  maxDeliveryRadiusKm: Number(process.env.MAX_DELIVERY_RADIUS_KM) || 15,
  whatsappApiUrl: process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v20.0',
  whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
  whatsappAccessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
  emailProvider: process.env.EMAIL_PROVIDER || 'resend',
  resendApiKey: process.env.RESEND_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || 'Shivam Bakery <orders@shivambakery.in>',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  taxRatePercent: Number(process.env.DEFAULT_TAX_RATE) || 5,
  deliveryFee: Number(process.env.DEFAULT_DELIVERY_FEE) || 40,
  freeDeliveryThreshold: Number(process.env.FREE_DELIVERY_THRESHOLD) || 499,
  loyaltyPointsPer100: Number(process.env.LOYALTY_POINTS_PER_100_INR) || 5,
  loyaltyPointValueInr: Number(process.env.LOYALTY_POINT_VALUE_INR) || 1,
};

export const isSupabaseConfigured =
  isNonEmpty(env.supabaseUrl) &&
  isNonEmpty(env.supabaseAnonKey) &&
  isNonEmpty(env.supabaseServiceRoleKey);

// Demo mode is ONLY allowed outside production when Supabase isn't configured
// (or when explicitly running tests).
export const isDemoMode =
  !isSupabaseConfigured && (env.demoModeRequested || env.nodeEnv !== 'production');

export function getIntegrationStatus() {
  return {
    database: {
      name: 'Supabase PostgreSQL',
      configured: isSupabaseConfigured,
      mode: isSupabaseConfigured ? 'supabase' : isDemoMode ? 'demo_json_store' : 'unconfigured',
      setupHint: isSupabaseConfigured
        ? null
        : 'Set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in .env and run supabase/migrations.',
    },
    razorpay: {
      name: 'Razorpay Payments',
      configured: isNonEmpty(env.razorpayKeyId) && isNonEmpty(env.razorpayKeySecret),
      setupHint: 'Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET in .env.',
    },
    googleMaps: {
      name: 'Google Maps Platform',
      configured: isNonEmpty(env.googleMapsApiKey),
      setupHint: 'Set GOOGLE_MAPS_API_KEY (and VITE_GOOGLE_MAPS_API_KEY for client embeds).',
    },
    whatsapp: {
      name: 'WhatsApp Business Cloud API',
      configured: isNonEmpty(env.whatsappPhoneNumberId) && isNonEmpty(env.whatsappAccessToken),
      setupHint: 'Set WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN in .env.',
    },
    email: {
      name: `Email (${env.emailProvider})`,
      configured:
        (env.emailProvider === 'resend' && isNonEmpty(env.resendApiKey)) ||
        (env.emailProvider === 'smtp' && isNonEmpty(env.smtpHost) && isNonEmpty(env.smtpUser)),
      setupHint: 'Set RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS in .env.',
    },
    qrCode: {
      name: 'Order QR Code Generator',
      configured: true,
      setupHint: null,
    },
  };
}
