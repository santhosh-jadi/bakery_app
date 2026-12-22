import { z } from 'zod';

export const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  phone: z.string().trim().min(10, 'Valid phone number required').max(15).optional().or(z.literal('')),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(10).max(15).optional(),
  avatar_url: z.string().url().optional().or(z.literal('')),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Home'),
  recipient_name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(10).max(15),
  line1: z.string().trim().min(5).max(200),
  line2: z.string().trim().max(200).optional().default(''),
  landmark: z.string().trim().max(120).optional().default(''),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: z.string().trim().regex(/^[0-9]{6}$/, 'Enter a valid 6-digit pincode'),
  is_default: z.boolean().optional().default(false),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/).optional(),
  description: z.string().trim().max(400).optional().default(''),
  image_url: z.string().url().optional().or(z.literal('')),
  sort_order: z.coerce.number().int().min(0).default(0),
  is_active: z.boolean().optional().default(true),
});

export const productSchema = z.object({
  category_id: z.string().min(1, 'Category is required'),
  name: z.string().trim().min(2).max(140),
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9-]+$/).optional(),
  short_description: z.string().trim().max(260).optional().default(''),
  description: z.string().trim().max(2000).optional().default(''),
  price: z.coerce.number().min(0),
  compare_at_price: z.coerce.number().min(0).nullable().optional(),
  cost_price: z.coerce.number().min(0).nullable().optional(),
  sku: z.string().trim().max(60).optional(),
  stock_qty: z.coerce.number().int().min(0).default(0),
  low_stock_threshold: z.coerce.number().int().min(0).default(10),
  weight_label: z.string().trim().max(40).optional().default(''),
  prep_time_mins: z.coerce.number().int().min(0).default(20),
  is_veg: z.boolean().optional().default(true),
  is_eggless: z.boolean().optional().default(true),
  is_featured: z.boolean().optional().default(false),
  is_available: z.boolean().optional().default(true),
  image_url: z.string().url().optional().or(z.literal('')),
  tags: z.array(z.string()).optional().default([]),
  menu_slot_ids: z.array(z.string()).optional().default([]),
});

export const cartItemSchema = z.object({
  product_id: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(50).default(1),
  notes: z.string().max(200).optional().default(''),
});

export const couponSchema = z.object({
  code: z.string().trim().min(3).max(30).transform((s) => s.toUpperCase()),
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().max(240).optional().default(''),
  discount_type: z.enum(['percent', 'fixed']),
  discount_value: z.coerce.number().positive(),
  min_order_amount: z.coerce.number().min(0).default(0),
  max_discount_amount: z.coerce.number().min(0).nullable().optional(),
  usage_limit: z.coerce.number().int().positive().nullable().optional(),
  is_active: z.boolean().optional().default(true),
});

export const checkoutSchema = z.object({
  fulfillment_type: z.enum(['delivery', 'pickup']).default('delivery'),
  address_id: z.string().optional(),
  address_snapshot: addressSchema.optional(),
  payment_method: z.enum(['online', 'cod']),
  coupon_code: z.string().trim().optional().or(z.literal('')),
  loyalty_points_to_redeem: z.coerce.number().int().min(0).optional().default(0),
  notes: z.string().trim().max(400).optional().default(''),
  items: z
    .array(
      z.object({
        product_id: z.string().min(1),
        quantity: z.coerce.number().int().min(1).max(50),
        notes: z.string().max(200).optional(),
      })
    )
    .optional(),
});

export const orderStatusSchema = z.object({
  status: z.enum([
    'pending',
    'confirmed',
    'preparing',
    'ready_for_pickup',
    'assigned',
    'out_for_delivery',
    'delivered',
    'cancelled',
    'refunded',
  ]),
  note: z.string().trim().max(300).optional().default(''),
});

export const customCakeSchema = z.object({
  cake_type: z.string().trim().min(2).max(60).default('Birthday Cake'),
  flavor: z.string().trim().min(2).max(80),
  weight_kg: z.coerce.number().min(0.5).max(25),
  tiers: z.coerce.number().int().min(1).max(5).default(1),
  is_eggless: z.boolean().default(true),
  shape: z.string().trim().min(2).max(40).default('Round'),
  frosting: z.string().trim().max(80).optional().default('Whipped Cream'),
  filling: z.string().trim().max(80).optional().default('Chocolate Ganache'),
  fulfillment_type: z.enum(['delivery', 'pickup']).default('delivery'),
  message_on_cake: z.string().trim().max(80).optional().default(''),
  design_notes: z.string().trim().max(600).optional().default(''),
  reference_image_url: z.string().url().optional().or(z.literal('')),
  delivery_date: z.string().min(8, 'Delivery date is required'),
  delivery_slot: z.string().min(2, 'Delivery slot is required'),
});

export const reviewSchema = z.object({
  product_id: z.string().min(1),
  order_id: z.string().optional(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(''),
  comment: z.string().trim().max(800).optional().default(''),
});

export const complaintSchema = z.object({
  order_id: z.string().optional(),
  subject: z.string().trim().min(3).max(140),
  description: z.string().trim().min(10).max(1200),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
});

export const assignDeliverySchema = z.object({
  order_id: z.string().min(1),
  partner_id: z.string().min(1),
  delivery_fee_earned: z.coerce.number().min(0).optional(),
});

export const otpVerifySchema = z.object({
  otp: z.string().trim().regex(/^[0-9]{6}$/, 'OTP must be 6 digits'),
});

export const inventoryAdjustSchema = z.object({
  product_id: z.string().min(1),
  change_qty: z.coerce.number().int().refine((v) => v !== 0, 'Change quantity cannot be zero'),
  reason: z.string().trim().min(2).max(120),
  note: z.string().trim().max(300).optional().default(''),
});
