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

  const applyTheme = (id: string) => {
    setTheme(id);
    document.documentElement.setAttribute('data-theme', id);
    document.body.setAttribute('data-theme', id);
    localStorage.setItem('plaza_theme', id);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.body.setAttribute('data-theme', theme);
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
          scrolled || location.pathname !== '/' ? 'glass-nav py-2.5 md:py-3' : 'bg-coffee/85 backdrop-blur-md py-2.5 md:bg-transparent md:backdrop-blur-none md:py-5'
        }`}
      >
        {/* Mobile Header: Hamburger Left | Logo Centered | Search + Cart Right */}
        <div className="relative mx-auto flex max-w-7xl items-center justify-between px-3.5 md:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle mobile menu"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <Link
            to="/"
            className="absolute left-1/2 flex -translate-x-1/2 items-center gap-2"
            aria-label="Food Plaza Home"
          >
            <span className="flex h-7 w-7 items-center justify-center border border-caramel/55 font-serif text-xs font-semibold tracking-wider text-caramel">
              FP
            </span>
            <div className="leading-none">
              <span className="font-serif text-base font-semibold tracking-[0.14em] text-warmwhite">
                FOOD
              </span>
              <span className="block text-[7.5px] font-medium uppercase tracking-[0.34em] text-caramel">
                Plaza
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream/85 transition hover:border-caramel hover:text-caramel"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open cart"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream/85 transition hover:border-caramel hover:text-caramel"
            >
              <ShoppingBag className="h-4 w-4" />
              {itemCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-caramel px-1 text-[9px] font-bold text-coffee">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Desktop / Tablet Header */}
        <div className="mx-auto hidden max-w-7xl items-center justify-between gap-2 px-6 md:flex lg:px-8">
          {/* Logo */}
          <Link to="/" className="group flex shrink-0 items-center gap-2.5" aria-label="Food Plaza Home">
            <span className="flex h-9 w-9 items-center justify-center border border-caramel/55 font-serif text-base font-semibold tracking-wider text-caramel transition-colors duration-300 group-hover:bg-caramel group-hover:text-coffee">
              FP
            </span>
            <div className="leading-none">
              <span className="font-serif text-xl font-semibold tracking-[0.14em] text-warmwhite">
                FOOD
              </span>
              <span className="block text-[9px] font-medium uppercase tracking-[0.34em] text-caramel">
                Plaza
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
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {/* Theme Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setThemeOpen((v) => !v)}
                aria-label="Switch theme"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-cream/15 text-cream/85 transition hover:border-caramel hover:text-caramel sm:h-9 sm:w-9"
              >
                <Palette className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>
              <AnimatePresence>
                {themeOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    className="absolute right-0 z-[90] mt-2 w-44 rounded-2xl border border-caramel/40 bg-coffee p-2 shadow-2xl"
                  >
                    <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-mutedgrey">
                      Choose Theme
                    </p>
                    {THEMES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          applyTheme(t.id);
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
              className="flex h-8 w-8 items-center justify-center rounded-full border border-cream/15 text-cream/85 transition hover:border-caramel hover:text-caramel sm:h-9 sm:w-9"
            >
              <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
              className="relative flex h-8 w-8 items-center justify-center rounded-full border border-cream/15 text-cream/85 transition hover:border-caramel hover:text-caramel sm:h-9 sm:w-9"
            >
              <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {itemCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-caramel px-1 text-[9px] font-bold text-coffee sm:h-5 sm:min-w-5 sm:text-[10px]">
                  {itemCount}
                </span>
              )}
            </button>

            <Link
              to="/menu"
              className="hidden items-center justify-center whitespace-nowrap rounded-full bg-caramel px-3.5 py-1.5 text-[11px] font-semibold tracking-wide text-coffee transition hover:brightness-110 active:scale-[0.98] sm:inline-flex"
            >
              Order Now
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle mobile menu"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-cream/15 text-cream md:hidden"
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
            className="fixed inset-x-0 top-[56px] z-40 border-b border-cream/10 bg-coffee/98 p-6 backdrop-blur-xl md:hidden"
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
              <div className="flex flex-wrap gap-2 border-t border-cream/10 pt-4">
                <p className="w-full text-[10px] font-semibold uppercase tracking-widest text-mutedgrey">
                  Color Theme
                </p>
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => applyTheme(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] transition ${
                      theme === t.id
                        ? 'border-caramel bg-caramel/20 font-semibold text-warmwhite'
                        : 'border-cream/15 text-cream/80'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-cream/30"
                      style={{ background: `linear-gradient(135deg, ${t.bg} 50%, ${t.swatch} 50%)` }}
                    />
                    {t.label}
                  </button>
                ))}
              </div>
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
