# SHIVAM BAKERY — Razorpay Payment Setup

1. Create a Razorpay account and generate Test/Live API keys.
2. Add to server `.env` (never expose secret to frontend):
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
   - `RAZORPAY_WEBHOOK_SECRET`
3. Configure webhook endpoint in Razorpay Dashboard:
   - URL: `https://<your-backend-domain>/api/v1/webhooks/razorpay`
   - Events: `payment.captured`, `payment.failed`, `refund.processed`
4. The backend validates both Checkout signatures (`/orders/:id/verify-payment`) and Webhook raw-body HMAC signatures (`/webhooks/razorpay`) with deduplication.
