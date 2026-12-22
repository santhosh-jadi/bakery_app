import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';

export default function OfferBanner({
  badge = 'Festival Special',
  title = 'Sweeten Every Celebration with SHIVAM BAKERY',
  description = 'Use code SHIVAM10 for 10% off your order above ₹399 or FRESH100 for ₹100 off celebration cakes.',
  ctaLabel = 'View All Offers',
  ctaTo = '/offers',
}) {
  return (
    <div className="overflow-hidden rounded-3xl bg-cocoa text-cream shadow-card">
      <div className="flex flex-col items-start justify-between gap-6 p-7 sm:flex-row sm:items-center sm:p-10">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-bakery-gold">
            <Sparkles className="h-3.5 w-3.5" />
            {badge}
          </span>
          <h3 className="mt-3 font-display text-2xl font-bold text-cream sm:text-3xl">{title}</h3>
          <p className="mt-2 text-sm text-cream/80">{description}</p>
        </div>
        <Link to={ctaTo} className="btn-accent shrink-0 !px-6 !py-3">
          {ctaLabel} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
