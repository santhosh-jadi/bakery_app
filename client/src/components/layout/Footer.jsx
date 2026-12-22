import { Link } from 'react-router-dom';
import { Cake, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-cocoa/10 bg-cocoa text-cream">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 sm:px-6 lg:px-8">
        <div>
          <div className="flex items-center gap-2">
            <Cake className="h-5 w-5 text-bakery-gold" />
            <span className="font-display text-lg font-bold tracking-wide">SHIVAM BAKERY</span>
          </div>
          <p className="mt-3 text-sm text-cream/75">
            Artisan cakes, flaky pastries, warm breads, and savory snacks crafted fresh every morning.
          </p>
        </div>
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-bakery-gold">Quick Links</h4>
          <ul className="mt-3 space-y-2 text-sm text-cream/80">
            <li><Link to="/menu" className="hover:text-bakery-gold">Browse Full Menu</Link></li>
            <li><Link to="/offers" className="hover:text-bakery-gold">Offers & Combos</Link></li>
            <li><Link to="/custom-cakes" className="hover:text-bakery-gold">Book Custom Cake</Link></li>
            <li><Link to="/about" className="hover:text-bakery-gold">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-bakery-gold">Contact & Location</Link></li>
            <li><Link to="/faq" className="hover:text-bakery-gold">FAQ</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-bakery-gold">Visit Us</h4>
          <p className="mt-3 flex items-start gap-2 text-sm text-cream/80">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-bakery-orange" />
            Shop 14, Main Market, Shivam Bakery Road, New Delhi 110001
          </p>
          <p className="mt-2 text-sm text-cream/75">Open daily: 7:00 AM – 10:30 PM</p>
        </div>
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-bakery-gold">Contact</h4>
          <p className="mt-3 text-sm text-cream/80">+91 98765 43210</p>
          <p className="mt-1 text-sm text-cream/80">hello@shivambakery.in</p>
        </div>
      </div>
      <div className="border-t border-cream/10 py-4 text-center text-xs text-cream/60 space-x-4">
        <span>© {new Date().getFullYear()} SHIVAM BAKERY. All rights reserved.</span>
        <Link to="/privacy" className="hover:text-bakery-gold">Privacy</Link>
        <Link to="/terms" className="hover:text-bakery-gold">Terms</Link>
        <Link to="/refund-policy" className="hover:text-bakery-gold">Refund Policy</Link>
      </div>
    </footer>
  );
}
