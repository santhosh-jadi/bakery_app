import { formatINR } from '../../utils/format.js';

export default function PriceSummary({
  subtotal = 0,
  discount = 0,
  loyaltyDiscount = 0,
  tax = 0,
  deliveryFee = 0,
  total = 0,
}) {
  return (
    <div className="space-y-2.5 text-sm">
      <div className="flex justify-between">
        <span className="text-bakery-charcoal/70">Subtotal</span>
        <span className="font-semibold text-cocoa">{formatINR(subtotal)}</span>
      </div>
      {discount > 0 && (
        <div className="flex justify-between text-emerald-700">
          <span>Offer / Coupon Discount</span>
          <span>−{formatINR(discount)}</span>
        </div>
      )}
      {loyaltyDiscount > 0 && (
        <div className="flex justify-between text-emerald-700">
          <span>Loyalty Points Discount</span>
          <span>−{formatINR(loyaltyDiscount)}</span>
        </div>
      )}
      <div className="flex justify-between">
        <span className="text-bakery-charcoal/70">GST</span>
        <span className="font-semibold text-cocoa">{formatINR(tax)}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-bakery-charcoal/70">Delivery Charge</span>
        <span className="font-semibold text-cocoa">
          {deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}
        </span>
      </div>
      <div className="flex justify-between border-t border-cocoa/10 pt-3 text-base font-bold text-cocoa">
        <span>Grand Total</span>
        <span>{formatINR(total)}</span>
      </div>
    </div>
  );
}
