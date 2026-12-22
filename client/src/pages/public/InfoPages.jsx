import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock, Tag, ChevronDown, ShieldCheck, FileText, RefreshCw } from 'lucide-react';
import { api } from '../../services/api.js';
import { Spinner } from '../../components/common/UI.jsx';

export function OffersPage() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/coupons/active')
      .then((res) => setCoupons(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading active offers..." />;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-cocoa">Offers & Combos</h1>
      <p className="mt-2 text-sm text-bakery-charcoal/70">
        Apply any active coupon code at checkout to unlock instant bakery savings.
      </p>
      <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {coupons.map((c) => (
          <div key={c.id} className="card border-bakery-gold/50 bg-cream p-6 space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cocoa px-3 py-1 font-mono text-xs font-bold text-bakery-gold">
              <Tag className="h-3.5 w-3.5" /> {c.code}
            </span>
            <h2 className="text-lg font-bold text-cocoa">{c.title}</h2>
            <p className="text-xs text-bakery-charcoal/75">{c.description}</p>
            <p className="pt-2 text-xs font-semibold text-bakery-orange">
              Min order: ₹{c.min_order_amount}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-8">
        <Link to="/menu" className="btn-accent">Order Now</Link>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="text-3xl font-bold text-cocoa">About SHIVAM BAKERY</h1>
      <div className="card p-8 space-y-4 text-sm leading-relaxed text-bakery-charcoal/85">
        <p>
          Born from a passion for warm ovens and honest ingredients, <strong>SHIVAM BAKERY</strong> crafts fresh cakes, flaky pastries, artisan sourdough, crispy snacks, and custom celebration centerpieces every single day.
        </p>
        <p>
          Our kitchen follows strict hygiene standards, small-batch baking, and zero shortcuts—whether you are picking up morning croissants, evening chai snacks, or a custom multi-tier wedding cake.
        </p>
      </div>
    </div>
  );
}

export function ContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-cocoa">Contact & Location</h1>
      <div className="mt-7 grid gap-6 md:grid-cols-2">
        <div className="card p-6 space-y-4 text-sm">
          <p className="flex items-start gap-2.5 text-cocoa">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-bakery-orange" />
            Shop 14, Main Market, Shivam Bakery Road, New Delhi 110001
          </p>
          <p className="flex items-center gap-2.5 text-cocoa">
            <Phone className="h-5 w-5 text-bakery-orange" /> +91 98765 43210
          </p>
          <p className="flex items-center gap-2.5 text-cocoa">
            <Mail className="h-5 w-5 text-bakery-orange" /> hello@shivambakery.in
          </p>
          <p className="flex items-center gap-2.5 text-cocoa">
            <Clock className="h-5 w-5 text-bakery-orange" /> Open daily: 7:00 AM – 10:30 PM
          </p>
        </div>
        <div className="card p-6 space-y-3">
          <h2 className="text-lg font-bold text-cocoa">Directions</h2>
          <p className="text-sm text-bakery-charcoal/75">
            Find us easily in the heart of Main Market. Click below to open turn-by-turn directions in Google Maps.
          </p>
          <a
            href="https://www.google.com/maps/search/?api=1&query=Shop+14+Main+Market+New+Delhi+110001"
            target="_blank"
            rel="noreferrer"
            className="btn-primary inline-flex"
          >
            Open in Google Maps
          </a>
        </div>
      </div>
    </div>
  );
}

const FAQS = [
  {
    q: 'Are your cakes available in 100% eggless options?',
    a: 'Yes! Almost our entire cake and pastry range is available eggless. Look for the green Eggless badge on each product card.',
  },
  {
    q: 'How far in advance should I book a custom cake?',
    a: 'We recommend booking standard designer cakes at least 24–48 hours in advance and multi-tier wedding cakes 5–7 days prior.',
  },
  {
    q: 'How does delivery OTP verification work?',
    a: 'Once you place an order, a secure 6-digit OTP appears on your Order Tracking page. Share it with your delivery partner at handoff to complete delivery.',
  },
  {
    q: 'Can I cancel my order?',
    a: 'Orders can be cancelled directly from your Order Tracking page while status is Pending or Confirmed, before preparation begins.',
  },
];

export function FaqPage() {
  const [open, setOpen] = useState(0);
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-cocoa">Frequently Asked Questions</h1>
      <div className="mt-7 space-y-3">
        {FAQS.map((item, idx) => (
          <div key={item.q} className="card overflow-hidden">
            <button
              onClick={() => setOpen(open === idx ? -1 : idx)}
              className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-cocoa"
            >
              {item.q}
              <ChevronDown
                className={`h-4 w-4 text-bakery-orange transition ${open === idx ? 'rotate-180' : ''}`}
              />
            </button>
            {open === idx && (
              <div className="border-t border-cocoa/10 px-5 py-4 text-sm text-bakery-charcoal/80">
                {item.a}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function PolicyPage({ kind }) {
  const map = {
    privacy: {
      icon: ShieldCheck,
      title: 'Privacy Policy',
      body: 'We collect only the information needed to fulfill your bakery orders, manage delivery addresses, and award loyalty points. We never sell customer data to third parties. Payment details are handled exclusively by Razorpay when activated.',
    },
    terms: {
      icon: FileText,
      title: 'Terms & Conditions',
      body: 'All product prices are listed in INR and are validated authoritatively by our server at checkout. Custom cake quotations are finalized by the bakery owner prior to preparation.',
    },
    refund: {
      icon: RefreshCw,
      title: 'Refund & Cancellation Policy',
      body: 'Orders may be cancelled prior to preparation for a full refund or restock. For damaged or incorrect deliveries, please raise a support ticket from your Profile page within 6 hours of delivery.',
    },
  };
  const cfg = map[kind] || map.privacy;
  const Icon = cfg.icon;
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card p-8 space-y-4">
        <Icon className="h-8 w-8 text-bakery-orange" />
        <h1 className="text-3xl font-bold text-cocoa">{cfg.title}</h1>
        <p className="text-sm leading-relaxed text-bakery-charcoal/85">{cfg.body}</p>
      </div>
    </div>
  );
}
