import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ChevronLeft, ChevronRight, Coffee, Star, UtensilsCrossed } from 'lucide-react';
import type { Product } from '../types';
import { formatINR } from '../lib/format';

interface MenuBookMobileProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
}

interface BookPage {
  id: string;
  title: string;
  subtitle: string;
  chapter: string;
  kind: 'cover' | 'items';
  items: Product[];
}

export const MenuBookMobile: React.FC<MenuBookMobileProps> = ({
  products,
  onSelectProduct,
}) => {
  const [pageIdx, setPageIdx] = useState(0);
  const [spreadIdx, setSpreadIdx] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const touchStartX = useRef<number | null>(null);

  const pages = useMemo<BookPage[]>(() => {
    const bySlug = (slugs: string[]) => products.filter((p) => slugs.includes(p.categorySlug));
    const combos = products.filter((p) => p.categorySlug === 'shakes' || p.isBestSeller).slice(0, 6);
    return [
      {
        id: 'cover',
        chapter: 'Edition 2026',
        title: 'FOOD PLAZA',
        subtitle: 'Artisanal Coffee & Kitchen',
        kind: 'cover',
        items: [],
      },
      {
        id: 'coffee',
        chapter: 'Chapter 01',
        title: 'Coffee & Beverages',
        subtitle: 'Single-origin espresso pours & slow cold brews',
        kind: 'items',
        items: bySlug(['coffee-beverages']),
      },
      {
        id: 'burgers',
        chapter: 'Chapter 02',
        title: 'Burgers & Sandwiches',
        subtitle: 'Brioche stacks & toasted sourdough melts',
        kind: 'items',
        items: bySlug(['burgers', 'sandwiches']),
      },
      {
        id: 'pizza',
        chapter: 'Chapter 03',
        title: 'Pizza & Pasta',
        subtitle: '48-hour fermented crusts & truffle ribbons',
        kind: 'items',
        items: bySlug(['pizza', 'pasta']),
      },
      {
        id: 'snacks',
        chapter: 'Chapter 04',
        title: 'Snacks & Small Plates',
        subtitle: 'Crisp sharing bowls crafted fresh',
        kind: 'items',
        items: bySlug(['snacks']),
      },
      {
        id: 'desserts',
        chapter: 'Chapter 05',
        title: 'Desserts & Patisserie',
        subtitle: 'Burnt Basque cheesecake & warm sweets',
        kind: 'items',
        items: bySlug(['desserts']),
      },
      {
        id: 'combos',
        chapter: 'Chapter 06',
        title: 'Special Combos & Shakes',
        subtitle: 'Chef pairings & velvety gelato shakes',
        kind: 'items',
        items: combos,
      },
    ];
  }, [products]);

  // Desktop 2-page spreads: [cover, coffee], [burgers, pizza], [snacks, desserts], [combos, null]
  const spreads = useMemo(() => {
    const out: Array<[BookPage, BookPage | null]> = [];
    for (let i = 0; i < pages.length; i += 2) {
      out.push([pages[i], pages[i + 1] || null]);
    }
    return out;
  }, [pages]);

  const currentPage = pages[pageIdx];
  const currentSpread = spreads[spreadIdx];

  const renderPageContent = (page: BookPage | null, side: 'left' | 'right' | 'single') => {
    if (!page) {
      return (
        <div className="flex h-full min-h-[540px] flex-col items-center justify-center p-10 text-center text-[#6e5a4d]">
          <Coffee className="h-10 w-10 text-[#9b6b3e]" />
          <h3 className="mt-4 font-serif text-3xl text-[#27170F]">Thank You for Dining With Us</h3>
          <p className="mt-2 max-w-xs text-xs leading-relaxed">
            Every cup is roasted in small batches and every plate is crafted fresh to order at
            FOOD PLAZA.
          </p>
        </div>
      );
    }

    if (page.kind === 'cover') {
      return (
        <div className="flex h-full min-h-[540px] flex-col items-center justify-between bg-gradient-to-br from-[#2b1910] via-[#1b100b] to-[#120a07] p-10 text-center text-cream">
          <div className="text-[10px] font-semibold uppercase tracking-[0.38em] text-caramel">
            Est. Bandra West · Mumbai
          </div>
          <div>
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-caramel/50 bg-espresso text-caramel shadow-lg">
              <Coffee className="h-7 w-7" />
            </span>
            <h2 className="mt-6 font-serif text-5xl font-medium tracking-[0.12em] text-warmwhite">
              PLAZA
            </h2>
            <p className="mt-1 text-xs uppercase tracking-[0.42em] text-caramel">Plaza</p>
            <div className="mx-auto my-6 h-[1px] w-24 bg-caramel/50" />
            <p className="font-serif text-xl italic text-cream/85">Good Food. Great Mood.</p>
            <p className="mt-2 text-xs text-mutedgrey">Interactive Digital Menu Book</p>
          </div>
          {side === 'single' ? (
            <button
              type="button"
              onClick={() => {
                setDirection(1);
                setPageIdx(1);
              }}
              className="btn-primary w-full justify-center py-3.5"
            >
              <BookOpen className="h-4 w-4" /> Open Menu Book
            </button>
          ) : (
            <p className="text-[10px] uppercase tracking-[0.3em] text-caramel/75">
              Turn page to explore →
            </p>
          )}
        </div>
      );
    }

    return (
      <div className="flex h-full min-h-[540px] flex-col p-6 sm:p-8">
        <div className="border-b border-[#27170F]/15 pb-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#9b6b3e]">
              {page.chapter}
            </span>
            <UtensilsCrossed className="h-3.5 w-3.5 text-[#9b6b3e]" />
          </div>
          <h3 className="mt-1 font-serif text-3xl font-semibold text-[#27170F]">{page.title}</h3>
          <p className="text-xs text-[#6e5a4d]">{page.subtitle}</p>
        </div>

        <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
          {page.items.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#6e5a4d]">
              Fresh dishes arriving shortly.
            </p>
          ) : (
            page.items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectProduct(item)}
                className="flex w-full items-center gap-3.5 rounded-xl border border-[#27170F]/10 bg-[#fffaf2] p-2.5 text-left shadow-sm transition hover:border-[#bd8755]/60 hover:shadow-md active:scale-[0.98]"
              >
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-16 w-16 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="truncate font-serif text-lg font-semibold leading-tight text-[#27170F]">
                      {item.name}
                    </h4>
                    <span className="shrink-0 text-sm font-bold text-[#9b6b3e]">
                      {formatINR(item.price)}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-[#6e5a4d]">
                    {item.description}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-[10px] font-medium text-[#6e5a4d]">
                    <span
                      className={`inline-block h-2 w-2 rounded-full ${
                        item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                      }`}
                    />
                    <span className="inline-flex items-center gap-0.5">
                      <Star className="h-2.5 w-2.5 fill-[#bd8755] text-[#bd8755]" />
                      {item.rating.toFixed(1)}
                    </span>
                    {item.customizationEnabled && (
                      <span className="rounded bg-[#bd8755]/20 px-1.5 py-0.5 text-[#7a4f28]">
                        Customisable
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#27170F]/10 pt-3 text-[11px] text-[#6e5a4d]">
          <span>Tap item to customise & order</span>
          <span className="font-semibold text-[#27170F]">FOOD PLAZA</span>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto w-full max-w-5xl py-4">
      {/* Chapter shortcuts */}
      <div className="mb-5 flex justify-start gap-2 overflow-x-auto pb-1 md:justify-center">
        {pages.map((p, idx) => {
          const activeMobile = idx === pageIdx;
          const activeDesktop = Math.floor(idx / 2) === spreadIdx;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setDirection(idx >= pageIdx ? 1 : -1);
                setPageIdx(idx);
                setSpreadIdx(Math.floor(idx / 2));
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                activeMobile || activeDesktop
                  ? 'border border-caramel/50 bg-caramel/15 text-caramel'
                  : 'border border-cream/15 bg-espresso/60 text-cream/75 hover:border-cream/30'
              }`}
            >
              {idx === 0 ? 'Cover' : p.title.split(' ')[0]}
            </button>
          );
        })}
      </div>

      {/* DESKTOP / LAPTOP: Open Two-Page Spread Book */}
      <div className="hidden md:block">
        <div className="relative mx-auto rounded-3xl border-[6px] border-[#2d1c12] bg-[#1e120b] p-3 shadow-[0_32px_90px_rgba(0,0,0,0.75)]">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={`spread-${spreadIdx}`}
              initial={{ opacity: 0.35, y: 12, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0.25, y: -12, scale: 0.985 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="relative grid grid-cols-2 overflow-hidden rounded-2xl bg-[#F7EFE3]"
            >
              {/* Left page */}
              <div className="relative bg-[#F7EFE3]">
                {renderPageContent(currentSpread[0], 'left')}
                {/* Inner spine shadow */}
                <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-black/20 via-black/5 to-transparent" />
              </div>

              {/* Right page */}
              <div className="relative bg-[#F5ECDE]">
                {renderPageContent(currentSpread[1], 'right')}
                {/* Inner spine shadow */}
                <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-black/20 via-black/5 to-transparent" />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-6 flex items-center justify-center gap-6">
          <button
            type="button"
            disabled={spreadIdx === 0}
            onClick={() => {
              setDirection(-1);
              setSpreadIdx((s) => s - 1);
            }}
            className="btn-outline px-6 py-2.5 text-xs disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" /> Previous Spread
          </button>
          <span className="text-xs font-medium tracking-wider text-mutedgrey">
            Spread {spreadIdx + 1} of {spreads.length}
          </span>
          <button
            type="button"
            disabled={spreadIdx === spreads.length - 1}
            onClick={() => {
              setDirection(1);
              setSpreadIdx((s) => s + 1);
            }}
            className="btn-primary px-6 py-2.5 text-xs disabled:opacity-30"
          >
            Next Spread <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* MOBILE: Swipeable Single-Page Book */}
      <div className="mx-auto max-w-md md:hidden">
        <div
          className="relative"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
            const delta = touchStartX.current - endX;
            touchStartX.current = null;
            if (Math.abs(delta) > 48) {
              if (delta > 0 && pageIdx < pages.length - 1) {
                setDirection(1);
                setPageIdx((i) => i + 1);
              } else if (delta < 0 && pageIdx > 0) {
                setDirection(-1);
                setPageIdx((i) => i - 1);
              }
            }
          }}
        >
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentPage.id}
              initial={{ opacity: 0.4, x: direction === 1 ? 42 : -42 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0.3, x: direction === 1 ? -42 : 42 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden rounded-r-2xl rounded-l-md border border-[#d8c8b0] bg-[#F7EFE3] shadow-2xl"
            >
              {renderPageContent(currentPage, 'single')}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <button
            type="button"
            disabled={pageIdx === 0}
            onClick={() => {
              setDirection(-1);
              setPageIdx((i) => i - 1);
            }}
            className="btn-outline px-4 py-2 text-xs disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>
          <span className="text-xs text-mutedgrey">
            Swipe · {pageIdx + 1} / {pages.length}
          </span>
          <button
            type="button"
            disabled={pageIdx === pages.length - 1}
            onClick={() => {
              setDirection(1);
              setPageIdx((i) => i + 1);
            }}
            className="btn-primary px-4 py-2 text-xs disabled:opacity-30"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
