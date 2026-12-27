import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PageFlip } from 'page-flip';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Plus,
  ShoppingBag,
  Star,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Product } from '../types';
import { formatINR } from '../lib/format';
import { useCartStore } from '../store/useCartStore';

interface RealFlipBookMenuProps {
  products: Product[];
  onCustomizeProduct: (product: Product) => void;
}

interface MenuSheet {
  id: string;
  chapter: string;
  title: string;
  subtitle: string;
  kind: 'cover' | 'intro' | 'items' | 'back';
  items: Product[];
}

export const RealFlipBookMenu: React.FC<RealFlipBookMenuProps> = ({
  products,
  onCustomizeProduct,
}) => {
  const bookContainerRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<PageFlip | null>(null);

  const [isBookOpen, setIsBookOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(8);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [cartPulse, setCartPulse] = useState(false);

  const addItem = useCartStore((s) => s.addItem);
  const items = useCartStore((s) => s.items);
  const totals = useCartStore((s) => s.totals);
  const setCartOpen = useCartStore((s) => s.setOpen);
  const cartCount = items.reduce((s, i) => s + i.quantity, 0);

  const sheets = useMemo<MenuSheet[]>(() => {
    const bySlug = (slugs: string[]) => products.filter((p) => slugs.includes(p.categorySlug));
    const combos = products
      .filter((p) => p.categorySlug === 'shakes' || p.isBestSeller)
      .slice(0, 6);

    return [
      {
        id: 'front-cover',
        chapter: 'Est. Bandra West · Mumbai',
        title: 'FOOD PLAZA',
        subtitle: 'Artisanal Coffee & Kitchen',
        kind: 'cover',
        items: [],
      },
      {
        id: 'page-1-intro',
        chapter: 'Page 1 · Welcome',
        title: 'The Plaza Story',
        subtitle: 'Single-origin roasting & slow-fermented craft',
        kind: 'intro',
        items: [],
      },
      {
        id: 'page-2-coffee',
        chapter: 'Page 2',
        title: 'Coffee & Beverages',
        subtitle: 'Espresso pours, velvet lattes & cold brews',
        kind: 'items',
        items: bySlug(['coffee-beverages']),
      },
      {
        id: 'page-3-burgers',
        chapter: 'Page 3',
        title: 'Burgers & Sandwiches',
        subtitle: 'Brioche smash stacks & sourdough melts',
        kind: 'items',
        items: bySlug(['burgers', 'sandwiches']),
      },
      {
        id: 'page-4-pizza',
        chapter: 'Page 4',
        title: 'Pizza & Pasta',
        subtitle: '48-hour sourdough crusts & truffle pasta',
        kind: 'items',
        items: bySlug(['pizza', 'pasta']),
      },
      {
        id: 'page-5-snacks',
        chapter: 'Page 5',
        title: 'Snacks & Small Plates',
        subtitle: 'Hand-cut truffle fries & garlic sourdough bites',
        kind: 'items',
        items: bySlug(['snacks']),
      },
      {
        id: 'page-6-desserts',
        chapter: 'Page 6',
        title: 'Desserts & Patisserie',
        subtitle: 'Burnt Basque cheesecake & warm sweets',
        kind: 'items',
        items: bySlug(['desserts']),
      },
      {
        id: 'page-7-combos',
        chapter: 'Page 7',
        title: 'Special Combos & Shakes',
        subtitle: 'Chef pairings & velvety gelato shakes',
        kind: 'items',
        items: combos,
      },
    ];
  }, [products]);

  const sheetsKey = useMemo(
    () => products.map((p) => `${p.id}:${p.price}:${p.isAvailable ? 1 : 0}`).join('|'),
    [products],
  );

  useEffect(() => {
    const el = bookContainerRef.current;
    if (!el || sheets.length === 0) return;

    let cancelled = false;
    let instance: PageFlip | null = null;

    const rafId = requestAnimationFrame(() => {
      if (cancelled || !bookContainerRef.current) return;
      const container = bookContainerRef.current;
      const pageNodes = container.querySelectorAll<HTMLElement>('.plaza-sheet');
      if (pageNodes.length === 0) return;

      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const isMobile = window.innerWidth < 768;

      try {
        instance = new PageFlip(container, {
          width: isMobile ? 310 : 410,
          height: isMobile ? 490 : 540,
          size: 'stretch',
          minWidth: isMobile ? 270 : 320,
          maxWidth: isMobile ? 410 : 450,
          minHeight: isMobile ? 460 : 480,
          maxHeight: isMobile ? 560 : 580,
          maxShadowOpacity: isMobile ? 0 : 0.22,
          showCover: true,
          mobileScrollSupport: true,
          useMouseEvents: true,
          disableFlipByClick: true,
          showPageCorners: !isMobile,
          swipeDistance: 22,
          flippingTime: mq.matches ? 100 : isMobile ? 420 : 520,
          drawShadow: !isMobile,
          usePortrait: isMobile,
          autoSize: true,
        });

        instance.loadFromHTML(pageNodes);
        setTotalPages(instance.getPageCount());
        setCurrentPage(0);
        setIsBookOpen(false);
        instance.on('flip', (e: { data: number }) => {
          setCurrentPage(e.data);
          setIsBookOpen(e.data > 0);
        });
        flipRef.current = instance;
      } catch (err) {
        console.error('[FlipBook] Init error:', err);
      }
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (instance) {
        try {
          instance.destroy();
        } catch {
          // ignore
        }
      }
      flipRef.current = null;
    };
  }, [sheetsKey]);

  const stopFlip = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const handleAddClick = async (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    const hasCustom =
      Boolean(product.customizationEnabled) &&
      Array.isArray(product.customizationGroups) &&
      product.customizationGroups.length > 0;

    if (hasCustom) {
      onCustomizeProduct(product);
      return;
    }

    await addItem({ productId: product.id, quantity: 1 }, false);
    setAddedId(product.id);
    setToast(`${product.name} added to your cart`);
    setCartPulse(true);
    setTimeout(() => setAddedId(null), 1400);
    setTimeout(() => setCartPulse(false), 700);
    setTimeout(() => setToast(null), 2600);
  };

  const openBook = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.currentTarget.blur();
    flipRef.current?.flip(1);
  };
  const closeBook = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.currentTarget.blur();
    flipRef.current?.flip(0);
  };
  const prevPage = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.blur();
    flipRef.current?.flipPrev('bottom');
  };
  const nextPage = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.blur();
    flipRef.current?.flipNext('bottom');
  };
  const goToPage = (idx: number) => {
    const inst = flipRef.current;
    const target = Math.max(0, Math.min(totalPages - 1, idx));
    setCurrentPage(target);
    setIsBookOpen(target > 0);
    if (!inst) return;
    try {
      // Adjacent jump: smooth curl; multi-page shortcut jump: instant turn (zero lag/ignored clicks)
      if (target === currentPage + 1) {
        inst.flipNext('bottom');
      } else if (target === currentPage - 1) {
        inst.flipPrev('bottom');
      } else {
        inst.turnToPage(target);
      }
    } catch {
      try {
        inst.turnToPage(target);
      } catch {
        // ignore
      }
    }
  };

  return (
    <div className="relative mx-auto w-full max-w-4xl py-2 sm:py-4">
      {/* Category Shortcuts + Open/Close & Floating Cart Bar */}
      <div className="relative z-20 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {sheets.slice(1).map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goToPage(idx + 1)}
              className={`shrink-0 touch-manipulation rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition active:scale-95 ${
                currentPage === idx + 1
                  ? 'bg-caramel text-coffee shadow-sm'
                  : 'border border-cream/15 bg-espresso/80 text-cream/85 hover:border-caramel/50'
              }`}
            >
              {s.title.split(' ')[0]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {isBookOpen ? (
            <button type="button" onClick={closeBook} className="btn-outline px-4 py-2 text-xs">
              <X className="h-3.5 w-3.5" /> Close Book
            </button>
          ) : (
            <button type="button" onClick={openBook} className="btn-primary px-4 py-2 text-xs">
              <BookOpen className="h-3.5 w-3.5" /> Open Menu Book
            </button>
          )}
          <motion.button
            type="button"
            animate={cartPulse ? { scale: [1, 1.18, 1] } : {}}
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-caramel/40 bg-espresso px-4 py-2 text-xs font-semibold text-warmwhite"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-caramel" />
            <span>{cartCount}</span>
            <span className="hidden text-caramel sm:inline">• {formatINR(totals.totalAmount)}</span>
          </motion.button>
        </div>
      </div>

      {/* Physical 3D Book Stage — isolated stacking/paint context so PageFlip transforms never flicker fixed nav bars */}
      <div
        style={{ contain: 'layout', isolation: 'isolate' }}
        className="relative z-0 flex items-center justify-center rounded-2xl border border-cream/10 bg-coffee/80 px-1 py-4 shadow-[inset_0_0_50px_rgba(0,0,0,0.6)] sm:rounded-3xl sm:px-5 sm:py-7"
      >
        <div
          key={sheetsKey}
          ref={bookContainerRef}
          className="mx-auto w-full max-w-[840px] select-none touch-pan-y"
          style={{ minHeight: 490 }}
        >
          {sheets.map((sheet, idx) => (
            <div
              key={sheet.id}
              data-density={idx === 0 ? 'hard' : 'soft'}
              className={`plaza-sheet overflow-hidden ${
                sheet.kind === 'cover'
                  ? 'border-2 border-caramel/60 bg-gradient-to-br from-[#2d1a10] via-[#1c100a] to-[#120a06] text-cream'
                  : 'border border-[#d8c8b0] bg-[#F7EFE3] text-[#27170F]'
              }`}
            >
              {/* Front Cover */}
              {sheet.kind === 'cover' && (
                <div className="relative flex h-full flex-col items-center justify-between p-5 text-center sm:p-9">
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/45 to-transparent" />
                  <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-caramel">
                    {sheet.chapter}
                  </p>

                  <div className="my-auto py-2">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-caramel/55 bg-espresso text-caramel shadow-lg sm:h-20 sm:w-20">
                      <Coffee className="h-7 w-7 sm:h-9 sm:w-9" />
                    </span>
                    <h2 className="mt-4 font-serif text-4xl font-medium tracking-[0.14em] text-warmwhite sm:mt-6 sm:text-5xl">
                      FOOD
                    </h2>
                    <p className="mt-0.5 text-xs uppercase tracking-[0.42em] text-caramel">Plaza</p>
                    <div className="mx-auto my-4 h-[1px] w-24 bg-caramel/50 sm:my-5" />
                    <p className="font-serif text-lg italic text-cream/85 sm:text-xl">
                      Good Food. Great Mood.
                    </p>
                    <p className="mt-1.5 text-[10px] text-mutedgrey sm:text-[11px]">
                      Drag corner or tap below to turn pages
                    </p>
                  </div>

                  <button
                    type="button"
                    onMouseDown={stopFlip}
                    onTouchStart={stopFlip}
                    onPointerDown={stopFlip}
                    onClick={(e) => {
                      e.stopPropagation();
                      openBook();
                    }}
                    className="btn-primary w-full max-w-[220px] justify-center py-2.5 text-xs sm:max-w-xs sm:py-3 sm:text-sm"
                  >
                    <BookOpen className="h-4 w-4" /> Explore Menu
                  </button>
                </div>
              )}

              {/* Page 1: Food Plaza Introduction */}
              {sheet.kind === 'intro' && (
                <div className="relative flex h-full flex-col justify-between bg-[#F3E8D7] p-5 sm:p-8">
                  <div className="pointer-events-none absolute inset-y-0 right-0 w-5 bg-gradient-to-l from-black/10 to-transparent" />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#9b6b3e]">
                      {sheet.chapter}
                    </span>
                    <h3 className="mt-1.5 font-serif text-3xl font-semibold text-[#27170F] sm:text-4xl">
                      {sheet.title}
                    </h3>
                    <div className="my-3 h-[1px] w-14 bg-[#bd8755] sm:my-4" />
                    <p className="text-xs leading-relaxed text-[#523e31] sm:text-sm">
                      Welcome to <strong>FOOD PLAZA</strong> — where small-batch single-origin
                      espresso meets 48-hour fermented sourdough and handcrafted European
                      patisserie.
                    </p>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#523e31] sm:mt-3 sm:text-sm">
                      Flip through each chapter to explore our live kitchen menu. Tap{' '}
                      <strong>+ Add</strong> on any dish to order instantly, or customise your
                      burger & coffee directly inside the book.
                    </p>
                  </div>

                  <div className="my-2 rounded-2xl border border-[#27170F]/10 bg-[#fffaf2] p-3 sm:p-4">
                    <p className="font-serif text-base font-semibold text-[#27170F] sm:text-lg">
                      Today’s House Highlights
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[11px] text-[#6e5a4d] sm:text-xs">
                      <li>• 100% Chikmagalur Single-Origin Arabica</li>
                      <li>• Customisable Burgers & Espresso Drinks</li>
                      <li>• Use coupon <strong>PLAZA20</strong> for 20% off</li>
                    </ul>
                  </div>

                  <div className="flex justify-between border-t border-[#27170F]/10 pt-2.5 text-[11px] text-[#6e5a4d]">
                    <span>Drag page corner to flip</span>
                    <span className="font-semibold text-[#27170F]">01</span>
                  </div>
                </div>
              )}

              {/* Dynamic Database Product Pages */}
              {sheet.kind === 'items' && (
                <div className="relative flex h-full flex-col p-5 sm:p-7">
                  <div
                    className={`pointer-events-none absolute inset-y-0 w-6 ${
                      idx % 2 === 1
                        ? 'right-0 bg-gradient-to-l from-black/15 to-transparent'
                        : 'left-0 bg-gradient-to-r from-black/15 to-transparent'
                    }`}
                  />
                  <div className="border-b border-[#27170F]/15 pb-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#9b6b3e]">
                        {sheet.chapter}
                      </span>
                      <UtensilsCrossed className="h-3.5 w-3.5 text-[#9b6b3e]" />
                    </div>
                    <h3 className="mt-0.5 font-serif text-2xl font-semibold text-[#27170F] sm:text-3xl">
                      {sheet.title}
                    </h3>
                    <p className="text-[11px] text-[#6e5a4d]">{sheet.subtitle}</p>
                  </div>

                  <div
                    className="mt-3 flex-1 space-y-2.5 overflow-y-auto overscroll-contain pr-1"
                    onWheel={(e) => e.stopPropagation()}
                  >
                    {sheet.items.length === 0 ? (
                      <p className="py-10 text-center text-xs text-[#6e5a4d]">
                        No items available in this chapter right now.
                      </p>
                    ) : (
                      sheet.items.map((item) => {
                        const justAdded = addedId === item.id;
                        const hasCustom =
                          Boolean(item.customizationEnabled) &&
                          Array.isArray(item.customizationGroups) &&
                          item.customizationGroups.length > 0;
                        return (
                          <div
                            key={item.id}
                            className="flex items-center gap-2.5 rounded-xl border border-[#27170F]/10 bg-[#fffaf2] p-2 shadow-sm"
                          >
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              loading="lazy"
                              className="h-14 w-14 shrink-0 rounded-lg object-cover sm:h-16 sm:w-16"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`h-2 w-2 shrink-0 rounded-full ${
                                    item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                                  }`}
                                />
                                <h4 className="truncate font-serif text-base font-semibold text-[#27170F] sm:text-lg">
                                  {item.name}
                                </h4>
                              </div>
                              <p className="line-clamp-1 text-[10px] text-[#6e5a4d]">
                                {item.description}
                              </p>
                              <div className="mt-1 flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9b6b3e]">
                                  {formatINR(item.price)}
                                  <span className="inline-flex items-center gap-0.5 text-[10px] font-normal text-[#6e5a4d]">
                                    <Star className="h-2.5 w-2.5 fill-[#bd8755] text-[#bd8755]" />
                                    {item.rating.toFixed(1)}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  disabled={!item.isAvailable}
                                  onMouseDown={stopFlip}
                                  onTouchStart={stopFlip}
                                  onPointerDown={stopFlip}
                                  onClick={(e) => handleAddClick(e, item)}
                                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-semibold transition active:scale-95 disabled:opacity-40 ${
                                    justAdded
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-[#27170F] text-[#F5EBDD] hover:bg-[#9b6b3e]'
                                  }`}
                                >
                                  {justAdded ? (
                                    <>
                                      <Check className="h-3 w-3" /> Added
                                    </>
                                  ) : (
                                    <>
                                      <Plus className="h-3 w-3" />
                                      {hasCustom ? 'Customise' : 'Add'}
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#27170F]/10 pt-2 text-[10px] text-[#6e5a4d]">
                    <span>FOOD PLAZA</span>
                    <span className="font-semibold text-[#27170F]">0{idx}</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="relative z-20 mt-5 flex items-center justify-between gap-2 sm:gap-4">
        <button type="button" onClick={prevPage} disabled={currentPage === 0} className="btn-outline px-4 py-2.5 text-xs disabled:opacity-35 sm:px-5">
          <ChevronLeft className="h-4 w-4" /> <span className="hidden sm:inline">Previous</span><span className="sm:hidden">Prev</span>
        </button>

        <span className="text-center text-[11px] font-medium tracking-wider text-mutedgrey sm:text-xs">
          Page {currentPage + 1} / {totalPages}
          <span className="hidden sm:inline"> · Drag any corner or swipe to flip</span>
        </span>

        <button
          type="button"
          onClick={nextPage}
          disabled={currentPage >= totalPages - 1}
          className="btn-primary px-4 py-2.5 text-xs disabled:opacity-35 sm:px-5"
        >
          <span className="hidden sm:inline">Next Page</span><span className="sm:hidden">Next</span> <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Non-intrusive "Added to your cart" Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="fixed bottom-6 left-1/2 z-[75] flex -translate-x-1/2 items-center gap-3 rounded-full border border-caramel/50 bg-espresso/95 px-5 py-3 text-xs text-warmwhite shadow-2xl backdrop-blur"
          >
            <Check className="h-4 w-4 text-emerald-400" />
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => {
                setToast(null);
                setCartOpen(true);
              }}
              className="rounded-full bg-caramel px-3 py-1 text-[10px] font-bold text-coffee"
            >
              View Cart
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
