import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../store/useCartStore';
import { formatINR } from '../lib/format';

export const CartDrawer: React.FC = () => {
  const {
    items,
    totals,
    hasPriceChanges,
    hasUnavailableItems,
    acknowledgePrices,
    isOpen,
    setOpen,
    updateQty,
    removeItem,
    applyCoupon,
    lastAddedLabel,
    lastAddedAt,
    clearToast,
  } = useCartStore();
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!lastAddedLabel) return;
    const t = setTimeout(() => clearToast(), 2600);
    return () => clearTimeout(t);
  }, [lastAddedAt, lastAddedLabel, clearToast]);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = await applyCoupon(couponInput.trim());
    if (res.ok) {
      setCouponMsg({ type: 'ok', text: `Coupon ${couponInput.trim().toUpperCase()} applied!` });
      setCouponInput('');
    } else {
      setCouponMsg({ type: 'err', text: res.error || 'Coupon not applicable' });
    }
  };

  return (
    <>
      <AnimatePresence>
        {lastAddedLabel && !isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-24 left-1/2 z-[75] flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-2.5 rounded-full border border-caramel/40 bg-espresso px-3.5 py-2 text-xs text-warmwhite shadow-2xl md:bottom-6 md:gap-3 md:px-4 md:py-2.5"
          >
            <Check className="h-4 w-4 shrink-0 text-emerald-400" />
            <span className="min-w-0 truncate">{lastAddedLabel}</span>
            <button
              type="button"
              onClick={() => {
                clearToast();
                setOpen(true);
              }}
              className="shrink-0 whitespace-nowrap rounded-full bg-caramel px-3 py-1 text-[10px] font-bold text-coffee"
            >
              View Cart
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
        <div className="fixed inset-0 z-[80] flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative flex h-full w-full max-w-md flex-col border-l border-caramel/20 bg-coffee shadow-2xl"
            aria-label="Shopping cart"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-cream/10 px-6 py-5">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-caramel" />
                <h2 className="font-serif text-2xl text-warmwhite">Your Order</h2>
                <span className="rounded-full bg-espresso px-2.5 py-0.5 text-xs text-caramel">
                  {items.reduce((s, i) => s + i.quantity, 0)} items
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close cart"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream hover:border-caramel hover:text-caramel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Items */}
            <div
              data-lenis-prevent
              onWheel={(e) => e.stopPropagation()}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-4"
            >
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-cream/10 bg-espresso/60 text-caramel">
                    <ShoppingBag className="h-8 w-8" />
                  </div>
                  <h3 className="mt-5 font-serif text-2xl text-warmwhite">Your cart is empty</h3>
                  <p className="mt-2 max-w-xs text-sm text-mutedgrey">
                    Explore our single-origin espresso pours, sourdough pizzas, and Basque cheesecake.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      navigate('/menu');
                    }}
                    className="btn-primary mt-6"
                  >
                    Explore Menu
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {(hasPriceChanges || hasUnavailableItems) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-100">
                      <span>
                        {hasUnavailableItems
                          ? 'Some items are sold out and excluded from totals.'
                          : 'Menu prices changed since you added these items.'}
                      </span>
                      <button
                        type="button"
                        onClick={() => acknowledgePrices()}
                        className="shrink-0 rounded-full bg-amber-400 px-3 py-1 text-[10px] font-bold text-coffee"
                      >
                        Review & Update
                      </button>
                    </div>
                  )}
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className={`flex gap-3.5 rounded-2xl border p-3 ${
                        item.unavailable
                          ? 'border-rose-500/35 bg-rose-950/20 opacity-75'
                          : 'border-cream/10 bg-espresso/50'
                      }`}
                    >
                      <img
                        src={item.productImage}
                        alt={item.productName}
                        className="h-20 w-20 shrink-0 rounded-xl object-cover"
                      />
                      <div className="flex flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-serif text-lg leading-snug text-warmwhite">
                            {item.productName}
                          </h4>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            aria-label={`Remove ${item.productName}`}
                            className="text-mutedgrey hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <p className="mt-0.5 text-[11px] text-mutedgrey">
                          {item.selectedCustomizations && item.selectedCustomizations.length > 0
                            ? item.selectedCustomizations
                                .map((c) => `${c.groupName}: ${c.optionName}`)
                                .join(' • ')
                            : [
                                item.selectedVariant,
                                ...(item.selectedAddons || []),
                                item.extraCheese ? 'Extra Cheese' : null,
                                item.spiceLevel ? `${item.spiceLevel} Spice` : null,
                              ]
                                .filter(Boolean)
                                .join(' • ')}
                        </p>
                        {item.specialInstructions && (
                          <p className="mt-0.5 text-[11px] italic text-caramel/90">
                            “{item.specialInstructions}”
                          </p>
                        )}
                        {item.unavailable && (
                          <p className="mt-1 text-[10px] font-semibold text-rose-400">
                            {item.unavailableReason || 'Currently sold out'}
                          </p>
                        )}
                        {item.priceChanged && item.previousUnitPrice != null && (
                          <p className="mt-1 text-[10px] text-amber-300">
                            Price updated: {formatINR(item.previousUnitPrice)} → {formatINR(item.unitPrice)}
                          </p>
                        )}

                        <div className="mt-auto flex items-center justify-between pt-2">
                          <div className="flex items-center gap-2 rounded-full border border-cream/15 bg-coffee px-1.5 py-0.5">
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, item.quantity - 1)}
                              className="flex h-6 w-6 items-center justify-center rounded-full text-cream hover:bg-espresso"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-5 text-center text-xs font-semibold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, item.quantity + 1)}
                              className="flex h-6 w-6 items-center justify-center rounded-full text-cream hover:bg-espresso"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="text-sm font-semibold text-warmwhite">
                            {formatINR(item.lineTotal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Totals */}
            {items.length > 0 && (
              <div className="border-t border-cream/10 bg-coffee p-6">
                <form onSubmit={handleApplyCoupon} className="mb-4 flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-caramel" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Coupon code (try PLAZA20)"
                      className="input-field py-2.5 pl-9 text-xs"
                    />
                  </div>
                  <button type="submit" className="btn-outline px-4 py-2 text-xs">
                    Apply
                  </button>
                </form>

                {couponMsg && (
                  <p
                    className={`mb-3 text-xs ${
                      couponMsg.type === 'ok' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {couponMsg.text}
                  </p>
                )}

                <div className="space-y-1.5 text-xs text-mutedgrey">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="text-cream">{formatINR(totals.subtotal)}</span>
                  </div>
                  {totals.discount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Discount ({totals.appliedCoupon})</span>
                      <span>-{formatINR(totals.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>GST & Taxes</span>
                    <span className="text-cream">{formatINR(totals.tax)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-mutedgrey/80">
                    <span>Delivery Fee</span>
                    <span>Selected at checkout</span>
                  </div>
                  <div className="mt-2 flex justify-between border-t border-cream/10 pt-2.5 text-base font-semibold text-warmwhite">
                    <span>Total Payable</span>
                    <span className="text-caramel">{formatINR(totals.totalAmount)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate('/checkout');
                  }}
                  className="btn-primary mt-5 w-full"
                >
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
    </>
  );
};
