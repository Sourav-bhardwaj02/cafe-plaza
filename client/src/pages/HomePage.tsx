import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  Coffee,
  Copy,
  Leaf,
  MapPin,
  Search,
  Armchair,
  Smartphone,
  Star,
  Store,
  Truck,
} from 'lucide-react';
import { api } from '../lib/api';
import { subscribeCatalogUpdates, useSiteStore } from '../lib/realtime';
import type { Category, Coupon, Product, Review } from '../types';
import { Hero3D } from '../components/Hero3D';
import { ProductCard } from '../components/ProductCard';
import { ProductModal } from '../components/ProductModal';
import { getInitials } from '../lib/format';
import { BlurReveal, MarqueeStrip, ShinyText, SpotlightCard } from '../components/ui/MotionEffects';

export const HomePage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [mobileSearch, setMobileSearch] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const settings = useSiteStore((s) => s.settings);
  const navigate = useNavigate();

  const sigRef = useRef<HTMLElement>(null);
  const { scrollYProgress: sigScroll } = useScroll({
    target: sigRef,
    offset: ['start end', 'end start'],
  });
  const sigImageY = useTransform(sigScroll, [0, 1], ['-8%', '8%']);

  const fetchHomeData = () => {
    setLoadError(null);
    Promise.all([
      api<{ categories: Category[] }>('/api/menu/categories'),
      api<{ products: Product[] }>('/api/menu/products?bestSeller=true'),
      api<{ coupons: Coupon[] }>('/api/menu/coupons'),
      api<{ reviews: Review[] }>('/api/menu/reviews?featured=true'),
    ])
      .then(([catRes, prodRes, cpnRes, revRes]) => {
        setCategories(catRes.categories);
        setBestSellers(prodRes.products.slice(0, 6));
        setCoupons(cpnRes.coupons);
        setReviews(revRes.reviews);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Could not load cafe catalog.');
      });
  };

  useEffect(() => {
    fetchHomeData();
    return subscribeCatalogUpdates(() => {
      fetchHomeData();
    });
  }, []);

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const pillars = [
    {
      icon: Leaf,
      title: 'Fresh Ingredients',
      desc: 'Single-origin Chikmagalur beans, organic sourdough flour, and daily farm produce.',
    },
    {
      icon: Award,
      title: 'Quality Food',
      desc: 'Every dish is crafted to order by chefs trained in modern European patisserie & roastery.',
    },
    {
      icon: Truck,
      title: 'Fast Delivery',
      desc: 'Temperature-controlled dispatch ensuring espresso stays velvety and crusts stay crisp.',
    },
    {
      icon: Smartphone,
      title: 'Easy Online Ordering',
      desc: 'Customise every shot, drizzle, and topping in seconds with secure Razorpay checkout.',
    },
    {
      icon: Armchair,
      title: 'Great Ambience',
      desc: 'Fluted espresso wood, warm pendant glow, and calm editorial acoustics for slow rituals.',
    },
  ];

  return (
    <div className="relative bg-coffee text-cream">
      {/* ==================== MOBILE-FIRST QUICK HUB (< md) ==================== */}
      <section className="px-4 pb-6 pt-20 md:hidden">
        <div className="flex items-center gap-1.5 text-[11px] text-caramel">
          <MapPin className="h-3.5 w-3.5" />
          <span>Bandra West · Open 7:30 AM – 11:30 PM</span>
        </div>
        <h1 className="mt-2 font-serif text-4xl font-medium leading-tight text-warmwhite">
          Good Food. <span className="italic text-caramel">Great Mood.</span>
        </h1>

        {/* Prominent Food Search */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(`/menu?search=${encodeURIComponent(mobileSearch.trim())}`);
          }}
          className="relative mt-4"
        >
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-caramel" />
          <input
            value={mobileSearch}
            onChange={(e) => setMobileSearch(e.target.value)}
            placeholder="Search coffee, burgers, pizza..."
            className="input-field rounded-full py-3.5 pl-11 pr-4"
          />
        </form>

        {/* 3 Clear Primary Actions: Dine In / Takeaway / Delivery */}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <Link
            to="/bookings"
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-caramel/30 bg-espresso/80 px-2 py-3.5 text-center"
          >
            <CalendarDays className="h-5 w-5 text-caramel" />
            <span className="text-xs font-semibold text-warmwhite">Dine In</span>
            <span className="text-[10px] text-mutedgrey">Book Table</span>
          </Link>
          <Link
            to="/menu?mode=pickup"
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-cream/15 bg-espresso/60 px-2 py-3.5 text-center"
          >
            <Store className="h-5 w-5 text-caramel" />
            <span className="text-xs font-semibold text-warmwhite">Takeaway</span>
            <span className="text-[10px] text-mutedgrey">Self Pickup</span>
          </Link>
          <Link
            to="/menu?mode=delivery"
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-cream/15 bg-espresso/60 px-2 py-3.5 text-center"
          >
            <Truck className="h-5 w-5 text-caramel" />
            <span className="text-xs font-semibold text-warmwhite">Delivery</span>
            <span className="text-[10px] text-mutedgrey">25–35 min</span>
          </Link>
        </div>

        <Link to="/menu" className="btn-primary mt-3.5 w-full justify-center py-2.5 text-xs">
          Explore Digital Menu <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>

      {/* ==================== B. FULL-SCREEN 3D HERO (DESKTOP / TABLET) ==================== */}
      <section className="relative hidden min-h-screen items-center overflow-hidden bg-radial-espresso pt-20 md:flex">
        {/* Ambient glow orbs */}
        <div className="pointer-events-none absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-caramel/10 blur-[120px]" />
        <div className="pointer-events-none absolute -right-24 bottom-10 h-96 w-96 rounded-full bg-espresso/90 blur-[110px]" />

        {/* 3D Interactive Canvas Layer — calm, authentic editorial framing */}
        <div className="pointer-events-none absolute inset-0 z-0 lg:left-[28%]">
          <div className="absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-caramel/10 blur-[130px]" />
          <div className="pointer-events-auto h-full w-full">
            <Hero3D />
          </div>
        </div>

        {/* Contrast gradient on left for crisp editorial typography */}
        <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-coffee via-coffee/75 to-transparent lg:w-[62%]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-40 bg-gradient-to-t from-coffee to-transparent" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65 }}
              className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.26em] text-caramel"
            >
              <span className="h-px w-8 bg-caramel/70" />
              Roastery & Kitchen · Bandra West
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.08 }}
              className="mt-5 font-serif text-5xl font-normal leading-[1.04] tracking-tight text-warmwhite sm:text-7xl lg:text-[5.25rem]"
            >
              Slow coffee.
              <br />
              <span className="italic text-caramel">Honest kitchen.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.18 }}
              className="mt-6 max-w-md text-sm leading-relaxed text-cream/75 sm:text-base"
            >
              Small-batch Chikmagalur espresso, 48-hour fermented sourdough pizza, and warm
              patisserie — made to order at Food Plaza.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.34 }}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <Link to="/menu" className="btn-primary px-8 py-3.5">
                Explore Menu
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/menu?bestSeller=true" className="btn-outline px-8 py-3.5">
                Order Now
              </Link>
            </motion.div>

            {/* Quick editorial metrics */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.55 }}
              className="mt-12 flex flex-wrap items-center gap-8 border-t border-cream/10 pt-6 text-xs text-mutedgrey"
            >
              <div>
                <p className="font-serif text-2xl text-warmwhite">4.9★</p>
                <p className="mt-0.5 uppercase tracking-wider">Guest Rating</p>
              </div>
              <div>
                <p className="font-serif text-2xl text-warmwhite">100%</p>
                <p className="mt-0.5 uppercase tracking-wider">Single-Origin Roast</p>
              </div>
              <div>
                <p className="font-serif text-2xl text-warmwhite">25 min</p>
                <p className="mt-0.5 uppercase tracking-wider">Avg. Fresh Delivery</p>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <motion.button
          type="button"
          onClick={() => document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' })}
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 2.2 }}
          aria-label="Scroll to categories"
          className="absolute bottom-8 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1 text-[10px] uppercase tracking-[0.26em] text-mutedgrey hover:text-caramel"
        >
          <span>Scroll</span>
          <ChevronDown className="h-4 w-4" />
        </motion.button>
      </section>

      {/* ==================== AUTHENTIC HOSPITALITY INFO STRIP (High Contrast) ==================== */}
      <div className="info-strip relative z-20">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 text-xs sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-medium">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="info-strip-icon h-4 w-4 shrink-0" />
              {settings?.address || '14 Linking Road, Bandra West, Mumbai'}
            </span>
            <span className="info-strip-divider hidden h-3.5 w-px sm:inline-block" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <Clock className="info-strip-icon h-4 w-4 shrink-0" />
              {settings?.openingHours ? `Open · ${settings.openingHours}` : 'Open Daily · 7:30 AM – 11:30 PM'}
            </span>
          </div>
          <div className="flex w-full items-center gap-2.5 sm:w-auto sm:gap-3">
            <Link
              to="/bookings"
              className="info-strip-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 font-semibold sm:flex-none sm:px-4"
            >
              <CalendarDays className="h-3.5 w-3.5 shrink-0" />
              Reserve a Table
            </Link>
            <Link
              to="/menu"
              className="info-strip-btn-secondary inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 font-semibold sm:flex-none sm:px-4"
            >
              Order Online
            </Link>
          </div>
        </div>
      </div>

      {loadError && (
        <div className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={fetchHomeData}
              className="rounded-full bg-rose-500/20 px-3 py-1 font-semibold text-white hover:bg-rose-500/35"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* ==================== C. FEATURED CATEGORIES ==================== */}
      <section id="categories" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-24 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-caramel">
              Curated Chapters
            </p>
            <h2 className="mt-2 font-serif text-4xl text-warmwhite sm:text-5xl">
              Explore Our Categories
            </h2>
          </div>
          <Link to="/menu" className="inline-flex items-center gap-2 text-sm text-caramel hover:underline">
            View Full Menu <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {categories.map((cat, idx) => (
            <motion.button
              key={cat.id}
              type="button"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: idx * 0.05 }}
              onClick={() => navigate(`/menu?category=${cat.slug}`)}
              className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-cream/10 bg-espresso text-left"
            >
              <img
                src={cat.imageUrl}
                alt={cat.name}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-coffee via-coffee/35 to-transparent transition-opacity group-hover:from-coffee/95" />
            <div className="absolute bottom-0 left-0 right-0 p-3.5 sm:p-5">
              <h3 className="font-serif text-lg leading-tight text-warmwhite transition-colors group-hover:text-caramel sm:text-2xl">
                {cat.name}
              </h3>
                <p className="mt-1 hidden text-xs text-cream/70 sm:line-clamp-1">
                  {cat.description}
                </p>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* ==================== D. BEST SELLERS ==================== */}
      <section className="section-contrast py-14 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-caramel">
                Guest Favourites
              </p>
              <h2 className="mt-2 font-serif text-4xl text-warmwhite sm:text-5xl">
                Best Sellers at Plaza
              </h2>
            </div>
            <Link to="/menu?bestSeller=true" className="btn-outline py-2.5 text-xs">
              Order All Classics
            </Link>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {bestSellers.map((prod) => (
              <ProductCard key={prod.id} product={prod} onSelect={setSelectedProduct} />
            ))}
          </div>
        </div>
      </section>

      {/* ==================== E. SIGNATURE EXPERIENCE ==================== */}
      <section ref={sigRef} className="relative h-[72vh] min-h-[520px] overflow-hidden">
        <motion.img
          style={{ y: sigImageY }}
          src="/images/signature-spread.jpg"
          alt="Food Plaza Signature Table Spread"
          className="absolute inset-0 h-[120%] w-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-coffee via-coffee/55 to-coffee/65" />

        <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col items-center justify-center px-4 text-center sm:px-6">
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-xs font-semibold uppercase tracking-[0.34em] text-caramel"
          >
            The Plaza Signature Ritual
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="mt-4 max-w-4xl font-serif text-4xl leading-[1.08] text-warmwhite sm:text-6xl lg:text-7xl"
          >
            Roasted in small batches.
            <br />
            <span className="italic text-caramel">Plated like art.</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="mt-6 max-w-xl text-sm leading-relaxed text-cream/85 sm:text-base"
          >
            From our 18-hour Kyoto cold brew tonic to 48-hour fermented burrata sourdough, every
            recipe honors patience, aroma, and warmth.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="mt-8"
          >
            <Link to="/menu" className="btn-primary px-8 py-3.5">
              Taste the Collection
              <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ==================== F. WHY CHOOSE FOOD PLAZA ==================== */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-24 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-caramel">
            Our Standard
          </p>
          <h2 className="mt-2 font-serif text-4xl text-warmwhite sm:text-5xl">
            Why Choose Food Plaza
          </h2>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {pillars.map((p, idx) => (
            <BlurReveal key={p.title} delay={idx * 0.05}>
              <SpotlightCard className="card-surface h-full p-6 text-center transition hover:border-caramel/45">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-caramel/30 bg-espresso text-caramel">
                  <p.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-serif text-xl text-warmwhite">{p.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-mutedgrey">{p.desc}</p>
              </SpotlightCard>
            </BlurReveal>
          ))}
        </div>
      </section>

      {/* ==================== G. SPECIAL OFFERS ==================== */}
      <section className="section-contrast py-14 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-caramel">
                Limited-Time Privileges
              </p>
              <h2 className="mt-2 font-serif text-4xl text-warmwhite sm:text-5xl">
                Special Offers & Combos
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs text-mutedgrey">
              <Clock className="h-4 w-4 text-caramel" /> Managed live from Food Plaza
            </span>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {coupons.map((cpn) => (
              <div
                key={cpn.id}
                className="relative flex flex-col overflow-hidden rounded-3xl border border-caramel/25 bg-gradient-to-br from-espresso via-espresso to-coffee p-7"
              >
                <span className="text-[10px] font-bold uppercase tracking-[0.26em] text-caramel">
                  {cpn.discountPercent}% Off Privilege
                </span>
                <h3 className="mt-2 font-serif text-3xl text-warmwhite">{cpn.title}</h3>
                <p className="mt-2 flex-1 text-sm text-mutedgrey">{cpn.description}</p>

                <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-dashed border-caramel/45 bg-coffee/80 px-4 py-2.5">
                  <code className="text-sm font-bold tracking-[0.18em] text-caramel">
                    {cpn.code}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy(cpn.code)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-cream hover:text-caramel"
                  >
                    {copiedCode === cpn.code ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== H. ABOUT FOOD PLAZA ==================== */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-24 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative overflow-hidden rounded-3xl border border-cream/10 lg:col-span-6"
          >
            <img
              src="/images/cafe-interior.jpg"
              alt="Food Plaza Interior Architecture"
              loading="lazy"
              className="aspect-[16/11] w-full object-cover"
            />
            <div className="absolute bottom-3 left-3 rounded-xl border border-caramel/30 bg-coffee/85 px-3.5 py-2 backdrop-blur sm:bottom-5 sm:left-5 sm:rounded-2xl sm:px-5 sm:py-3">
              <p className="font-serif text-base text-warmwhite sm:text-xl">Est. Bandra West</p>
              <p className="text-[10px] uppercase tracking-widest text-caramel sm:text-[11px]">
                Coffee Roastery & Kitchen
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="lg:col-span-6"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-caramel">
              Our Story
            </p>
            <h2 className="mt-2 font-serif text-4xl leading-tight text-warmwhite sm:text-5xl">
              Crafted for calm mornings and unforgettable plates.
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-mutedgrey sm:text-base">
              Born from a love for Japanese minimalist coffee bars and warm European bistros,
              FOOD PLAZA brings together precision roasting, honest ingredients, and serene design.
              Every bean is roasted in small batches, every sourdough loaf is naturally leavened for
              48 hours, and every cup leaves our bar with care.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-mutedgrey sm:text-base">
              Whether you join us at our fluted espresso counter or order straight to your doorstep,
              our philosophy remains unchanged: extraordinary flavour, effortless hospitality, zero
              compromises.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/bookings" className="btn-primary">
                <CalendarDays className="h-4 w-4" />
                Reserve a Table
              </Link>
              <Link to="/menu" className="btn-outline">
                Explore Our Menu
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ==================== I. TESTIMONIALS ==================== */}
      <section className="border-t border-cream/5 bg-coffee py-14 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-caramel">
              Guest Stories
            </p>
            <h2 className="mt-2 font-serif text-4xl text-warmwhite sm:text-5xl">
              Loved by Coffee Purists
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {reviews.map((rev) => (
              <div key={rev.id} className="card-surface flex flex-col p-6">
                <div className="flex gap-1 text-caramel">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-caramel" />
                  ))}
                </div>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-cream/85">
                  “{rev.comment}”
                </p>
                <div className="mt-5 flex items-center gap-3 border-t border-cream/10 pt-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-espresso text-xs font-semibold text-caramel ring-1 ring-caramel/30">
                    {getInitials(rev.authorName)}
                  </span>
                  <span className="text-sm font-medium text-warmwhite">{rev.authorName}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
    </div>
  );
};
