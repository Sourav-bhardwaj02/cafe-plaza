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
  Smartphone,
  Sparkles,
  Star,
  Store,
  Truck,
} from 'lucide-react';
import { api } from '../lib/api';
import type { Category, Coupon, Product, Review } from '../types';
import { Hero3D } from '../components/Hero3D';
import { ProductCard } from '../components/ProductCard';
import { ProductModal } from '../components/ProductModal';
import { getInitials } from '../lib/format';

export const HomePage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [mobileSearch, setMobileSearch] = useState('');
  const navigate = useNavigate();

  const sigRef = useRef<HTMLElement>(null);
  const { scrollYProgress: sigScroll } = useScroll({
    target: sigRef,
    offset: ['start end', 'end start'],
  });
  const sigImageY = useTransform(sigScroll, [0, 1], ['-8%', '8%']);

  useEffect(() => {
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
      .catch(() => {});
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
      icon: Sparkles,
      title: 'Great Ambience',
      desc: 'Fluted espresso wood, warm pendant glow, and calm editorial acoustics for slow rituals.',
    },
  ];

  return (
    <div className="bg-coffee text-cream">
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

        {/* 3D Interactive Canvas Layer */}
        <div className="absolute inset-0 z-0 lg:left-[26%]">
          <Hero3D />
        </div>

        {/* Contrast gradient on left for crisp editorial typography */}
        <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-coffee via-coffee/75 to-transparent lg:w-[62%]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-40 bg-gradient-to-t from-coffee to-transparent" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="inline-flex items-center gap-2 rounded-full border border-caramel/35 bg-espresso/70 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-caramel backdrop-blur"
            >
              <Coffee className="h-3.5 w-3.5" />
              Your Daily Dose of Happiness
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.1 }}
              className="mt-6 font-serif text-5xl font-medium leading-[1.02] tracking-tight text-warmwhite sm:text-7xl lg:text-[5.5rem]"
            >
              GOOD FOOD.
              <br />
              <span className="italic text-caramel">GREAT MOOD.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.22 }}
              className="mt-6 max-w-lg text-base leading-relaxed text-cream/80 sm:text-lg"
            >
              Freshly prepared, beautifully served. Experience your favourite flavours at Plaza
              Cafe.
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
              <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-5">
                <h3 className="font-serif text-xl text-warmwhite transition-colors group-hover:text-caramel sm:text-2xl">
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
      <section className="border-y border-cream/5 bg-[#120b08] py-14 md:py-24">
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
          alt="Plaza Cafe Signature Table Spread"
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

      {/* ==================== F. WHY CHOOSE PLAZA CAFE ==================== */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-24 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-caramel">
            Our Standard
          </p>
          <h2 className="mt-2 font-serif text-4xl text-warmwhite sm:text-5xl">
            Why Choose Plaza Cafe
          </h2>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {pillars.map((p, idx) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.06 }}
              className="card-surface p-6 text-center transition hover:border-caramel/40"
            >
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-caramel/30 bg-espresso text-caramel">
                <p.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-serif text-xl text-warmwhite">{p.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-mutedgrey">{p.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ==================== G. SPECIAL OFFERS ==================== */}
      <section className="border-y border-cream/5 bg-[#120b08] py-14 md:py-24">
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
              <Clock className="h-4 w-4 text-caramel" /> Managed live from Plaza Cafe
            </span>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {coupons.map((cpn) => (
              <div
                key={cpn.id}
                className="relative flex flex-col overflow-hidden rounded-3xl border border-caramel/25 bg-gradient-to-br from-espresso via-[#20140d] to-[#160F0B] p-7"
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

      {/* ==================== H. ABOUT PLAZA CAFE ==================== */}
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
              alt="Plaza Cafe Interior Architecture"
              loading="lazy"
              className="aspect-[16/11] w-full object-cover"
            />
            <div className="absolute bottom-5 left-5 rounded-2xl border border-caramel/30 bg-coffee/85 px-5 py-3 backdrop-blur">
              <p className="font-serif text-xl text-warmwhite">Est. Bandra West</p>
              <p className="text-[11px] uppercase tracking-widest text-caramel">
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
              PLAZA CAFE brings together precision roasting, honest ingredients, and serene design.
              Every bean is roasted in small batches, every sourdough loaf is naturally leavened for
              48 hours, and every cup leaves our bar with care.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-mutedgrey sm:text-base">
              Whether you join us at our fluted espresso counter or order straight to your doorstep,
              our philosophy remains unchanged: extraordinary flavour, effortless hospitality, zero
              compromises.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/menu" className="btn-primary">
                Explore Our Menu
              </Link>
              <Link to="/track" className="btn-outline">
                Track Your Order
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ==================== I. TESTIMONIALS ==================== */}
      <section className="border-t border-cream/5 bg-[#120b08] py-14 md:py-24">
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
