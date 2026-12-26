import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Coffee, Menu, Palette, Search, ShoppingBag, User, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCartStore } from '../store/useCartStore';
import { useAuthStore } from '../store/useAuthStore';

const THEMES = [
  { id: 'espresso', label: 'Espresso', swatch: '#BD8755', bg: '#160F0B' },
  { id: 'matcha', label: 'Matcha', swatch: '#8FB57A', bg: '#0C1510' },
  { id: 'mocha-rose', label: 'Mocha Rose', swatch: '#D48D96', bg: '#160E11' },
  { id: 'daylight', label: 'Cream Light', swatch: '#A66831', bg: '#F6EFE6' },
] as const;

export const Navbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('plaza_theme') || 'espresso');
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('plaza_theme', theme);
  }, [theme]);
  const location = useLocation();
  const navigate = useNavigate();

  const items = useCartStore((s) => s.items);
  const setCartOpen = useCartStore((s) => s.setOpen);
  const user = useAuthStore((s) => s.user);
  const itemCount = items.reduce((s, i) => s + i.quantity, 0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate(`/menu?search=${encodeURIComponent(searchText.trim())}`);
    setSearchText('');
  };

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'Explore Menu', to: '/menu' },
    { label: 'Book Table', to: '/bookings' },
    { label: 'About Us', to: '/#about' },
    { label: 'Contact', to: '/#contact' },
  ];

  const handleAnchorNav = (to: string) => {
    if (to.startsWith('/#')) {
      const id = to.slice(2);
      if (location.pathname !== '/') {
        navigate('/');
        setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 150);
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    navigate(to);
  };

  return (
    <>
      <header
        style={{ transform: 'translate3d(0,0,0)', WebkitBackfaceVisibility: 'hidden', backfaceVisibility: 'hidden' }}
        className={`fixed inset-x-0 top-0 z-[60] will-change-transform transition-all duration-300 ${
          scrolled || location.pathname !== '/' ? 'glass-nav py-3' : 'bg-transparent py-5'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link to="/" className="group flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-caramel/40 bg-espresso/90 text-caramel transition-transform duration-300 group-hover:scale-105">
              <Coffee className="h-5 w-5" />
            </span>
            <div className="leading-none">
              <span className="font-serif text-xl font-semibold tracking-[0.14em] text-warmwhite">
                PLAZA
              </span>
              <span className="block text-[9px] font-medium uppercase tracking-[0.34em] text-caramel">
                Cafe
              </span>
            </div>
          </Link>

          {/* Center Links */}
          <nav className="hidden items-center gap-8 md:flex" aria-label="Primary navigation">
            {navLinks.map((link) => (
              <button
                key={link.label}
                type="button"
                onClick={() => handleAnchorNav(link.to)}
                className={`relative text-sm tracking-wide transition-colors hover:text-caramel ${
                  location.pathname === link.to ? 'text-caramel' : 'text-cream/85'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Theme Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setThemeOpen((v) => !v)}
                aria-label="Switch theme"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream/85 transition hover:border-caramel hover:text-caramel"
              >
                <Palette className="h-4 w-4" />
              </button>
              <AnimatePresence>
                {themeOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    className="absolute right-0 mt-2 w-44 rounded-2xl border border-caramel/30 bg-coffee/95 p-2 shadow-2xl backdrop-blur-xl"
                  >
                    <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-mutedgrey">
                      Choose Theme
                    </p>
                    {THEMES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setTheme(t.id);
                          setThemeOpen(false);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs transition ${
                          theme === t.id
                            ? 'bg-caramel/20 font-semibold text-warmwhite'
                            : 'text-cream/80 hover:bg-espresso'
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-full border border-cream/30"
                          style={{ background: `linear-gradient(135deg, ${t.bg} 50%, ${t.swatch} 50%)` }}
                        />
                        {t.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream/85 transition hover:border-caramel hover:text-caramel"
            >
              <Search className="h-4 w-4" />
            </button>

            <Link
              to={
                user
                  ? user.role === 'ADMIN'
                    ? '/admin'
                    : user.role === 'DELIVERY'
                      ? '/delivery'
                      : '/profile'
                  : '/auth'
              }
              aria-label="User profile"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream/85 transition hover:border-caramel hover:text-caramel sm:flex"
            >
              <User className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open cart"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream/85 transition hover:border-caramel hover:text-caramel"
            >
              <ShoppingBag className="h-4 w-4" />
              {itemCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-caramel px-1 text-[10px] font-bold text-coffee">
                  {itemCount}
                </span>
              )}
            </button>

            <Link to="/menu" className="btn-primary hidden px-4 py-1.5 text-[11px] sm:inline-flex">
              Order Now
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle mobile menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream md:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Inline Search Drop */}
        <AnimatePresence>
          {searchOpen && (
            <motion.form
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              onSubmit={handleSearchSubmit}
              className="mx-auto mt-3 max-w-xl px-4"
            >
              <div className="flex items-center gap-2 rounded-full border border-caramel/40 bg-coffee/95 p-1.5 pl-5 shadow-2xl backdrop-blur-xl">
                <Search className="h-4 w-4 text-caramel" />
                <input
                  type="text"
                  autoFocus
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search espresso, burrata pizza, cheesecake..."
                  className="w-full bg-transparent text-sm text-cream outline-none placeholder:text-mutedgrey/70"
                />
                <button type="submit" className="btn-primary py-2 text-xs">
                  Search
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-x-0 top-[64px] z-40 border-b border-cream/10 bg-coffee/98 p-6 backdrop-blur-xl md:hidden"
          >
            <div className="flex flex-col gap-4">
              {navLinks.map((link) => (
                <button
                  key={link.label}
                  type="button"
                  onClick={() => handleAnchorNav(link.to)}
                  className="text-left font-serif text-2xl text-cream transition hover:text-caramel"
                >
                  {link.label}
                </button>
              ))}
              <div className="mt-2 flex gap-3 border-t border-cream/10 pt-4">
                <Link to="/menu" className="btn-primary flex-1 text-center text-xs">
                  Order Now
                </Link>
                <Link to="/track" className="btn-outline flex-1 text-center text-xs">
                  Track Order
                </Link>
              </div>
              <div className="flex gap-4 pt-2 text-xs text-mutedgrey">
                <Link to="/admin" className="hover:text-caramel">Admin Portal</Link>
                <Link to="/delivery" className="hover:text-caramel">Delivery Portal</Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
