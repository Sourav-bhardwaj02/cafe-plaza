import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useCartStore } from '../store/useCartStore';
import { formatINR } from '../lib/format';

export const CartPage: React.FC = () => {
  const { items, totals, updateQty, removeItem, applyCoupon } = useCartStore();
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await applyCoupon(couponInput.trim());
    setCouponMsg(res.ok ? `Coupon ${couponInput.toUpperCase()} applied!` : res.error || 'Invalid coupon');
  };

  if (items.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-coffee px-4 pt-24 text-center">
        <ShoppingBag className="h-12 w-12 text-caramel" />
        <h1 className="mt-4 font-serif text-4xl text-warmwhite">Your Cart is Empty</h1>
        <p className="mt-2 text-sm text-mutedgrey">
          Discover single-origin coffee, sourdough pizzas, and Basque cheesecake.
        </p>
        <Link to="/menu" className="btn-primary mt-6">
          Explore Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-coffee pb-24 pt-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-caramel">Your Bag</p>
        <h1 className="mt-1 font-serif text-5xl text-warmwhite">Shopping Cart</h1>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {items.map((item) => (
              <div key={item.id} className="card-surface flex gap-4 p-4">
                <img
                  src={item.productImage}
                  alt={item.productName}
                  className="h-24 w-24 shrink-0 rounded-2xl object-cover"
                />
                <div className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${item.productId}`}
                      className="font-serif text-2xl text-warmwhite hover:text-caramel"
                    >
                      {item.productName}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-mutedgrey hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-mutedgrey">
                    {item.selectedCustomizations && item.selectedCustomizations.length > 0
                      ? item.selectedCustomizations
                          .map((c) => `${c.groupName}: ${c.optionName}`)
                          .join(' • ')
                      : item.selectedVariant || 'Standard'}
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <div className="flex items-center gap-2 rounded-full border border-cream/15 bg-coffee px-2 py-1">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, item.quantity - 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-espresso"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, item.quantity + 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-espresso"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="text-base font-semibold text-caramel">
                      {formatINR(item.lineTotal)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5">
            <div className="card-surface sticky top-28 p-6">
              <h2 className="font-serif text-2xl text-warmwhite">Bill Summary</h2>
              <form onSubmit={handleCoupon} className="mt-4 flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-caramel" />
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="PLAZA20"
                    className="input-field py-2.5 pl-9 text-xs"
                  />
                </div>
                <button type="submit" className="btn-outline px-4 py-2 text-xs">
                  Apply
                </button>
              </form>
              {couponMsg && <p className="mt-2 text-xs text-caramel">{couponMsg}</p>}

              <div className="mt-5 space-y-2 border-t border-cream/10 pt-4 text-sm text-mutedgrey">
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
                <div className="flex justify-between">
                  <span>Delivery Charge</span>
                  <span className="text-cream">
                    {totals.deliveryCharge === 0 ? 'FREE' : formatINR(totals.deliveryCharge)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-cream/10 pt-3 text-lg font-semibold text-warmwhite">
                  <span>Total Payable</span>
                  <span className="text-caramel">{formatINR(totals.totalAmount)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="btn-primary mt-6 w-full"
              >
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
