import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Clock,
  Heart,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  Store,
  Truck,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatINR } from '../lib/format';
import { useSiteStore } from '../lib/realtime';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import type { Category, Product } from '../types';

interface MobileHomeViewProps {
  categories: Category[];
  products: Product[];
  onSelectProduct: (product: Product) => void;
  loading: boolean;
}

/**
 * Parses common opening hours like "7:30 AM – 11:30 PM" to show a real local Open/Closed indicator.
 * Returns null if format cannot be parsed reliably so we never fabricate status.
 */
function computeOpenStatus(hours?: string): boolean | null {
  if (!hours) return null;
  const match = hours.match(/(\d{1,2}):(\d{2})\s*(AM|PM)\s*[–-]\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return null;
  const toMins = (hStr: string, mStr: string, mer: string) => {
    let h = parseInt(hStr, 10) % 12;
    if (mer.toUpperCase() === 'PM') h += 12;
    return h * 60 + parseInt(mStr, 10);
  };
  const start = toMins(match[1], match[2], match[3]);
  const end = toMins(match[4], match[5], match[6]);
  const now = new Date();
  const current = now.getHours() * 60 + now.getMinutes();
  if (end >= start) return current >= start && current <= end;
  return current >= start || current <= end;
}

function compactLocation(address?: string): string {
  if (!address) return '';
  const parts = address.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 3) return `${parts[1]}, ${parts[2].replace(/\d{6}/g, '').trim()}`;
  return parts.slice(0, 2).join(', ');
}

function shortCategoryLabel(name: string): string {
  return name.replace(/\s*&\s*Beverages/i, '').replace(/Wood-Fired\s*/i, '').trim();
}

export const MobileHomeView: React.FC<MobileHomeViewProps> = ({
  categories,
  products,
  onSelectProduct,
  loading,
}) => {
  const navigate = useNavigate();
  const settings = useSiteStore((s) => s.settings);
  const user = useAuthStore((s) => s.user);
  const toggleFavourite = useAuthStore((s) => s.toggleFavourite);
  const addItem = useCartStore((s) => s.addItem);
  const setOrderMode = useCartStore((s) => s.fetchCart);

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [addingId, setAddingId] = useState<string | null>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const isOpenNow = useMemo(() => computeOpenStatus(settings?.openingHours), [settings?.openingHours]);

  // Debounced live product search against database
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(() => {
      api<{ products: Product[] }>(`/api/menu/products?search=${encodeURIComponent(trimmed)}`)
        .then((res) => setSuggestions(res.products.slice(0, 6)))
        .catch(() => setSuggestions([]))
        .finally(() => setSearching(false));
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredSpecials = useMemo(() => {
    if (selectedCategory === 'all') {
      const best = products.filter((p) => p.isBestSeller);
      return (best.length >= 4 ? best : products).slice(0, 8);
    }
    return products.filter((p) => p.categorySlug === selectedCategory).slice(0, 8);
  }, [products, selectedCategory]);

  const handleModeClick = (mode: 'DELIVERY' | 'PICKUP') => {
    setOrderMode(mode).catch(() => {});
    navigate(`/menu?mode=${mode.toLowerCase()}`);
  };

  const handleCardAdd = async (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    if (!product.isAvailable) return;
    const isCustomizable =
      Boolean(product.customizationEnabled) &&
      Array.isArray(product.customizationGroups) &&
      product.customizationGroups.length > 0;
    if (isCustomizable) {
      onSelectProduct(product);
      return;
    }
    setAddingId(product.id);
    try {
      await addItem({
        productId: product.id,
        quantity: 1,
        selectedVariant: product.variants[0]?.name || null,
      });
    } finally {
      setAddingId(null);
    }
  };

  const handleFav = async (e: React.MouseEvent, productId: string) => {
    e.stopPropagation();
    if (!user) {
      navigate('/auth');
      return;
    }
    await toggleFavourite(productId);
  };

  const locationText = compactLocation(settings?.address);
  const hoursText = settings?.openingHours || '';

  return (
    <div className="bg-coffee px-4 pb-6 pt-[66px] md:hidden">
      {/* ==================== LOCATION & OPENING HOURS (LIVE FROM BACKEND) ==================== */}
      {(locationText || hoursText) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 pt-1 text-[11px]">
          <div className="flex min-w-0 items-center gap-1.5 text-cream/80">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-caramel" />
            <span className="truncate font-medium">{locationText || 'Loading location…'}</span>
          </div>
          {hoursText && (
            <div className="flex shrink-0 items-center gap-1.5 text-mutedgrey">
              {isOpenNow !== null && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    isOpenNow
                      ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                      : 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${isOpenNow ? 'bg-emerald-400' : 'bg-rose-400'}`}
                  />
                  {isOpenNow ? 'Open' : 'Closed'}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-[10px]">
                <Clock className="h-3 w-3 text-caramel" />
                {hoursText.replace(/^Mon–Sun:\s*/i, '')}
              </span>
            </div>
          )}
        </div>
      )}

      {/* ==================== EDITORIAL HERO SECTION ==================== */}
      <section className="relative overflow-hidden rounded-[26px] border border-caramel/20 bg-gradient-to-br from-espresso via-coffee to-coffee p-5 shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
        {/* Warm ambient corner glow */}
        <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-caramel/15 blur-3xl" />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="max-w-[58%]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-caramel">
              {settings?.cafeName || 'FOOD PLAZA'}
            </p>
            <h1 className="mt-1.5 font-serif text-[2.05rem] font-medium leading-[1.03] tracking-tight text-warmwhite">
              Good Food.
              <span className="block italic text-caramel">Great Mood.</span>
            </h1>
            <p className="mt-2.5 text-[11px] font-medium tracking-wide text-cream/75">
              Coffee · Food · Conversations
            </p>
          </div>

          {/* Photorealistic ceramic latte hero visual — zero heavy 3D JS on mobile */}
          <div className="relative -mr-3 h-36 w-36 shrink-0 overflow-hidden rounded-full ring-1 ring-caramel/30 shadow-[0_16px_32px_rgba(0,0,0,0.55)]">
            <img
              src="/images/cat-coffee.jpg"
              alt="Freshly poured specialty latte with rosetta art"
              loading="eager"
              decoding="async"
              {...({ fetchpriority: 'high' } as React.ImgHTMLAttributes<HTMLImageElement>)}
              className="h-full w-full scale-110 object-cover object-center"
            />
            <div className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_24px_rgba(22,15,11,0.55)]" />
          </div>
        </div>
      </section>

      {/* ==================== PROMINENT ROUNDED SEARCH BAR ==================== */}
      <div ref={searchBoxRef} className="relative mt-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSearchOpen(false);
            navigate(`/menu?search=${encodeURIComponent(query.trim())}`);
          }}
          className="relative flex items-center rounded-full border border-cream/15 bg-espresso/90 shadow-[0_8px_24px_rgba(0,0,0,0.28)] focus-within:border-caramel/60"
        >
          <Search className="pointer-events-none ml-4 h-4 w-4 shrink-0 text-caramel" />
          <input
            type="search"
            value={query}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search coffee, burgers, pizza..."
            aria-label="Search menu items"
            className="w-full bg-transparent px-3 py-3 text-xs text-warmwhite outline-none placeholder:text-mutedgrey/80"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSuggestions([]);
              }}
              aria-label="Clear search"
              className="mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-mutedgrey hover:text-cream"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/menu?focus=filters')}
            aria-label="Filter menu"
            className="mr-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-cream/15 bg-coffee text-caramel transition hover:border-caramel"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>
        </form>

        {/* Live Search Suggestions */}
        {searchOpen && query.trim().length > 0 && (
          <div
            role="listbox"
            className="absolute inset-x-0 z-40 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-caramel/30 bg-espresso p-2 shadow-2xl"
          >
            {searching ? (
              <p className="px-3 py-4 text-center text-xs text-mutedgrey">Searching menu…</p>
            ) : suggestions.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-mutedgrey">
                No dishes found for “{query.trim()}”
              </p>
            ) : (
              suggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    onSelectProduct(item);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-coffee/70"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-10 w-10 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-warmwhite">{item.name}</p>
                    <p className="text-[11px] text-caramel">{formatINR(item.price)}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-mutedgrey" />
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* ==================== THREE PRIMARY ORDERING CARDS (SINGLE ROW) ==================== */}
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        <Link
          to="/bookings"
          className="group relative flex flex-col justify-between rounded-2xl border border-caramel/35 bg-gradient-to-b from-espresso to-coffee p-3 shadow-[0_10px_24px_rgba(0,0,0,0.3)] transition active:scale-[0.97]"
        >
          <div className="flex items-start justify-between">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-caramel/15 text-caramel">
              <CalendarDays className="h-4 w-4" />
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-mutedgrey/70 transition group-hover:translate-x-0.5 group-hover:text-caramel" />
          </div>
          <div className="mt-3">
            <p className="text-xs font-semibold leading-tight text-warmwhite">Dine In</p>
            <p className="mt-0.5 text-[10px] leading-tight text-mutedgrey">Book a Table</p>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => handleModeClick('PICKUP')}
          className="group relative flex flex-col justify-between rounded-2xl border border-cream/15 bg-gradient-to-b from-espresso to-coffee p-3 text-left shadow-[0_10px_24px_rgba(0,0,0,0.3)] transition active:scale-[0.97]"
        >
          <div className="flex items-start justify-between">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cream/10 text-caramel">
              <Store className="h-4 w-4" />
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-mutedgrey/70 transition group-hover:translate-x-0.5 group-hover:text-caramel" />
          </div>
          <div className="mt-3">
            <p className="text-xs font-semibold leading-tight text-warmwhite">Takeaway</p>
            <p className="mt-0.5 text-[10px] leading-tight text-mutedgrey">Self Pickup</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleModeClick('DELIVERY')}
          className="group relative flex flex-col justify-between rounded-2xl border border-cream/15 bg-gradient-to-b from-espresso to-coffee p-3 text-left shadow-[0_10px_24px_rgba(0,0,0,0.3)] transition active:scale-[0.97]"
        >
          <div className="flex items-start justify-between">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cream/10 text-caramel">
              <Truck className="h-4 w-4" />
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-mutedgrey/70 transition group-hover:translate-x-0.5 group-hover:text-caramel" />
          </div>
          <div className="mt-3">
            <p className="text-xs font-semibold leading-tight text-warmwhite">Delivery</p>
            <p className="mt-0.5 text-[10px] leading-tight text-mutedgrey">25–35 min</p>
          </div>
        </button>
      </div>

      {/* ==================== EXPLORE DIGITAL MENU CTA ==================== */}
      <Link
        to="/menu?view=book"
        className="mt-4 flex w-full items-center justify-between rounded-full bg-gradient-to-r from-[#F5EBDD] via-[#E8CFAF] to-[#BD8755] px-5 py-3.5 text-sm font-semibold text-[#160F0B] shadow-[0_12px_30px_rgba(189,135,85,0.28)] transition active:scale-[0.985]"
      >
        <span>Explore Digital Menu</span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#160F0B]/15">
          <ArrowRight className="h-4 w-4" />
        </span>
      </Link>

      {/* ==================== OUR SPECIALS SECTION ==================== */}
      <section className="mt-7">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-caramel">
              Handcrafted Daily
            </p>
            <h2 className="mt-0.5 font-serif text-3xl leading-none text-warmwhite">Our Specials</h2>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1 text-xs font-semibold text-caramel"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Category filter pills — synced from live DB categories */}
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 rounded-full px-4 py-1.5 text-[11px] font-semibold transition ${
              selectedCategory === 'all'
                ? 'bg-caramel text-coffee'
                : 'border border-cream/15 bg-espresso/70 text-cream/85'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-[11px] font-semibold transition ${
                selectedCategory === cat.slug
                  ? 'bg-caramel text-coffee'
                  : 'border border-cream/15 bg-espresso/70 text-cream/85'
              }`}
            >
              {shortCategoryLabel(cat.name)}
            </button>
          ))}
        </div>

        {/* 2-Column Mobile Product Grid */}
        {loading && products.length === 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-56 animate-pulse rounded-2xl bg-espresso/60" />
            ))}
          </div>
        ) : filteredSpecials.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-cream/10 bg-espresso/50 p-6 text-center text-xs text-mutedgrey">
            No items in this category yet.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {filteredSpecials.map((product) => {
              const isFav = user?.favouriteIds?.includes(product.id);
              const isCustomizable =
                Boolean(product.customizationEnabled) &&
                Array.isArray(product.customizationGroups) &&
                product.customizationGroups.length > 0;

              return (
                <article
                  key={product.id}
                  onClick={() => onSelectProduct(product)}
                  className="flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-cream/10 bg-espresso/90 shadow-[0_10px_24px_rgba(0,0,0,0.3)] transition active:scale-[0.99]"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-coffee">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-coffee/65 via-transparent to-transparent" />

                    {product.isBestSeller && (
                      <span className="absolute left-2 top-2 rounded-full bg-caramel px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-coffee">
                        Bestseller
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={(e) => handleFav(e, product.id)}
                      aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
                      className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-coffee/75 text-cream backdrop-blur"
                    >
                      <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-caramel text-caramel' : ''}`} />
                    </button>

                    <span
                      title={product.isVeg ? 'Veg' : 'Non-Veg'}
                      className={`absolute bottom-2 left-2 h-3 w-3 rounded-[3px] border bg-coffee/85 p-[2px] ${
                        product.isVeg ? 'border-emerald-400' : 'border-rose-400'
                      }`}
                    >
                      <span
                        className={`block h-full w-full rounded-full ${
                          product.isVeg ? 'bg-emerald-400' : 'bg-rose-400'
                        }`}
                      />
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-2.5">
                    <h3 className="line-clamp-1 font-serif text-[17px] font-medium leading-tight text-warmwhite">
                      {product.name}
                    </h3>
                    <p className="mt-1 line-clamp-1 text-[10px] leading-snug text-mutedgrey">
                      {product.description}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between gap-1.5 pt-1">
                      <span className="text-xs font-bold text-warmwhite">
                        {formatINR(product.price)}
                      </span>
                      <button
                        type="button"
                        disabled={!product.isAvailable || addingId === product.id}
                        onClick={(e) => handleCardAdd(e, product)}
                        className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-caramel px-2.5 py-1 text-[10px] font-bold text-coffee transition active:scale-95 disabled:opacity-45"
                      >
                        {!product.isAvailable ? (
                          'Sold'
                        ) : addingId === product.id ? (
                          '...'
                        ) : isCustomizable ? (
                          <>Custom</>
                        ) : (
                          <>
                            <Plus className="h-3 w-3" /> Add
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
