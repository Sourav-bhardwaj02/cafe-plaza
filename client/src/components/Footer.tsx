import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Coffee, Instagram, Mail, MapPin, Phone, Twitter } from 'lucide-react';
import { useSiteStore } from '../lib/realtime';

export const Footer: React.FC = () => {
  const settings = useSiteStore((s) => s.settings);
  const content = useSiteStore((s) => s.content);
  const phone = settings?.contactNumber || '+91 98765 43210';
  const email = settings?.email || 'hello@plazacafe.in';
  const address = settings?.address || '14 Linking Road, Bandra West, Mumbai, Maharashtra 400050';
  const hours = settings?.openingHours || 'Mon–Sun: 7:30 AM – 11:30 PM';
  const cafeName = settings?.cafeName || 'FOOD PLAZA';

  return (
    <footer id="contact" className="section-contrast pt-16 pb-28 md:pt-20 md:pb-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand */}
          <div className="lg:col-span-4">
            <Link to="/" className="flex items-center gap-3" aria-label="Food Plaza Home">
              <span className="flex h-10 w-10 items-center justify-center border border-caramel/50 font-serif text-lg font-semibold tracking-wider text-caramel">
                FP
              </span>
              <div>
                <p className="font-serif text-2xl font-semibold tracking-[0.14em] text-warmwhite">
                  {cafeName}
                </p>
                <p className="text-[10px] uppercase tracking-[0.28em] text-caramel">
                  {settings?.tagline || 'Your Daily Dose of Happiness'}
                </p>
              </div>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-mutedgrey">
              Single-origin espresso pours, 48-hour fermented sourdough, and handcrafted patisserie —
              served in an atmosphere built for slow mornings and warm evenings.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <a
                href={content?.instagramUrl || 'https://instagram.com'}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/15 text-cream/80 transition hover:border-caramel hover:text-caramel"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href={content?.twitterUrl || 'https://twitter.com'}
                target="_blank"
                rel="noreferrer"
                aria-label="Twitter"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/15 text-cream/80 transition hover:border-caramel hover:text-caramel"
              >
                <Twitter className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h4 className="font-serif text-lg text-warmwhite">Quick Links</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-mutedgrey">
              <li><Link to="/" className="transition hover:text-caramel">Home</Link></li>
              <li><Link to="/menu" className="transition hover:text-caramel">Explore Menu</Link></li>
              <li><Link to="/bookings" className="transition hover:text-caramel">Book a Table</Link></li>
              <li><Link to="/track" className="transition hover:text-caramel">Track Order</Link></li>
              <li><Link to="/profile" className="transition hover:text-caramel">My Account</Link></li>
              <li><Link to="/admin" className="transition hover:text-caramel">Admin Dashboard</Link></li>
              <li><Link to="/delivery" className="transition hover:text-caramel">Delivery Portal</Link></li>
            </ul>
          </div>

          {/* Categories */}
          <div className="lg:col-span-2">
            <h4 className="font-serif text-lg text-warmwhite">Menu</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-mutedgrey">
              <li><Link to="/menu?category=coffee-beverages" className="transition hover:text-caramel">Coffee & Beverages</Link></li>
              <li><Link to="/menu?category=burgers" className="transition hover:text-caramel">Burgers</Link></li>
              <li><Link to="/menu?category=pizza" className="transition hover:text-caramel">Wood-Fired Pizza</Link></li>
              <li><Link to="/menu?category=pasta" className="transition hover:text-caramel">Pasta</Link></li>
              <li><Link to="/menu?category=desserts" className="transition hover:text-caramel">Desserts</Link></li>
              <li><Link to="/menu?category=shakes" className="transition hover:text-caramel">Shakes</Link></li>
            </ul>
          </div>

          {/* Contact & Map */}
          <div className="lg:col-span-4">
            <h4 className="font-serif text-lg text-warmwhite">Visit Us</h4>
            <ul className="mt-4 space-y-3 text-sm text-mutedgrey">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-caramel" />
                <span>{address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-caramel" />
                <a href={`tel:${phone.replace(/\s+/g, '')}`} className="hover:text-caramel">{phone}</a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-caramel" />
                <a href={`mailto:${email}`} className="hover:text-caramel">{email}</a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-caramel" />
                <span>{hours}</span>
              </li>
            </ul>
            <div className="mt-4 overflow-hidden rounded-xl border border-cream/10">
              <iframe
                title="Food Plaza Location Map"
                src="https://www.openstreetmap.org/export/embed.html?bbox=72.826%2C19.054%2C72.842%2C19.066&layer=mapnik&marker=19.060%2C72.834"
                className="h-32 w-full opacity-80 grayscale transition duration-500 hover:grayscale-0"
                loading="lazy"
              />
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-cream/10 pt-8 text-xs text-mutedgrey sm:flex-row">
          <p>© {new Date().getFullYear()} FOOD PLAZA. All rights reserved.</p>
          <div className="flex gap-6">
            <Link to="/privacy" className="hover:text-caramel">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-caramel">Terms & Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
