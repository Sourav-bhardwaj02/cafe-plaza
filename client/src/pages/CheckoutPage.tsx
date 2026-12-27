import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  Store,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { ApiError, api } from '../lib/api';
import { formatINR } from '../lib/format';
import { useCartStore } from '../store/useCartStore';
import { useAuthStore } from '../store/useAuthStore';
import type { Order } from '../types';
import { PaymentOverlay, type PaymentAnimState } from '../components/PaymentOverlay';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

interface PaymentConfig {
  razorpayConfigured: boolean;
  razorpayKeyId: string | null;
  demoPaymentMode: boolean;
  codEnabled: boolean;
  merchantName: string;
}

export const CheckoutPage: React.FC = () => {
  const { items, totals, lastOrderType, hasPriceChanges, hasUnavailableItems, acknowledgePrices, fetchCart, clearCart } = useCartStore();
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const idempotencyRef = useRef<{ sig: string; key: string } | null>(null);

  const [orderType, setOrderType] = useState<'DELIVERY' | 'PICKUP'>(lastOrderType || 'DELIVERY');
  const [paymentMethod, setPaymentMethod] = useState<'RAZORPAY' | 'COD'>('RAZORPAY');
  const [payConfig, setPayConfig] = useState<PaymentConfig | null>(null);

  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [houseNumber, setHouseNumber] = useState('');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [pincode, setPincode] = useState('400050');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [animState, setAnimState] = useState<PaymentAnimState>('IDLE');

  // Demo Sandbox Modal state (only shown when live Razorpay credentials aren't configured)
  const [demoModal, setDemoModal] = useState<{
    order: Order;
    razorpayOrderId: string;
  } | null>(null);
  const [demoMethod, setDemoMethod] = useState<'UPI' | 'CARD' | 'NETBANKING' | 'WALLET'>('UPI');

  useEffect(() => {
    fetchCart(orderType);
  }, [orderType, fetchCart]);

  useEffect(() => {
    if (user) {
      setCustomerName((v) => v || user.fullName);
      setCustomerEmail((v) => v || user.email);
      setCustomerPhone((v) => v || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    api<PaymentConfig>('/api/payments/config')
      .then(setPayConfig)
      .catch(() => {});

    // Recovery check: if a previous payment was interrupted, check true server-side status first
    const pendingOrderId = sessionStorage.getItem('plaza_pending_order_id');
    if (pendingOrderId) {
      api<{ paid: boolean; orderNumber: string; orderId: string }>(
        `/api/payments/order/${encodeURIComponent(pendingOrderId)}/status`,
      )
        .then((st) => {
          if (st.paid) {
            sessionStorage.removeItem('plaza_pending_order_id');
            setError(
              `Your recent order ${st.orderNumber} is already paid! You can track it from Track Order.`,
            );
          }
        })
        .catch(() => {
          sessionStorage.removeItem('plaza_pending_order_id');
        });
    }
  }, []);

  const loadRazorpayScript = () =>
    new Promise<boolean>((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (items.length === 0) {
      setError('Your cart is empty.');
      return;
    }

    const orderableItems = items.filter((i) => !i.unavailable);
    if (orderableItems.length === 0) {
      setError('All items in your cart are currently unavailable.');
      return;
    }

    const cartSig = JSON.stringify({
      orderType,
      paymentMethod,
      coupon: totals.appliedCoupon,
      total: totals.totalAmount,
      items: orderableItems.map((i) => [i.id, i.quantity, i.unitPrice]),
    });
    if (!idempotencyRef.current || idempotencyRef.current.sig !== cartSig) {
      idempotencyRef.current = {
        sig: cartSig,
        key: `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`,
      };
    }

    setSubmitting(true);
    setAnimState('INITIATING');
    try {
      const orderRes = await api<{ order: Order }>('/api/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyRef.current.key },
        body: JSON.stringify({
          orderType,
          paymentMethod,
          customerName,
          customerPhone,
          customerEmail,
          deliveryAddress:
            orderType === 'DELIVERY'
              ? { houseNumber, street, landmark, city, pincode }
              : null,
          deliveryInstructions,
          couponCode: totals.appliedCoupon,
          expectedTotal: totals.totalAmount,
          items: orderableItems.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            selectedVariant: i.selectedVariant,
            selectedAddons: i.selectedAddons,
            selectedCustomizations: i.selectedCustomizations?.map((c) => ({
              groupId: c.groupId,
              optionId: c.optionId,
            })),
            extraCheese: i.extraCheese,
            spiceLevel: i.spiceLevel,
            specialInstructions: i.specialInstructions,
          })),
        }),
      });

      const createdOrder = orderRes.order;
      idempotencyRef.current = null;

      if (paymentMethod === 'COD') {
        setAnimState('IDLE');
        sessionStorage.removeItem('plaza_pending_order_id');
        await clearCart();
        navigate(`/payment/success`, { state: { order: createdOrder } });
        return;
      }

      sessionStorage.setItem('plaza_pending_order_id', createdOrder.id);

      // Create Razorpay order on backend
      const rzp = await api<{
        mode: 'LIVE' | 'DEMO';
        keyId: string;
        razorpayOrderId: string;
        amount: number;
        currency: string;
        merchantName: string;
      }>('/api/payments/razorpay/create', {
        method: 'POST',
        body: JSON.stringify({ orderId: createdOrder.id }),
      });

      if (rzp.mode === 'DEMO') {
        setAnimState('IDLE');
        setDemoModal({ order: createdOrder, razorpayOrderId: rzp.razorpayOrderId });
        setSubmitting(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error('Unable to load Razorpay Checkout SDK.');
      }

      setAnimState('PROCESSING');
      const checkout = new window.Razorpay({
        key: rzp.keyId,
        amount: rzp.amount,
        currency: rzp.currency,
        name: rzp.merchantName || 'FOOD PLAZA',
        description: `Order ${createdOrder.orderNumber}`,
        order_id: rzp.razorpayOrderId,
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: customerPhone,
        },
        theme: { color: '#BD8755' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          setAnimState('VERIFYING');
          try {
            const verified = await api<{ order: Order }>('/api/payments/razorpay/verify', {
              method: 'POST',
              body: JSON.stringify({
                orderId: createdOrder.id,
                ...response,
              }),
            });
            setAnimState('SUCCESS');
            await clearCart();
            setTimeout(() => {
              setAnimState('IDLE');
              navigate(`/payment/success`, { state: { order: verified.order } });
            }, 1300);
          } catch (vErr) {
            setAnimState('FAILED');
            setTimeout(() => {
              setAnimState('IDLE');
              navigate('/payment/failed', {
                state: {
                  orderNumber: createdOrder.orderNumber,
                  reason: vErr instanceof Error ? vErr.message : 'Signature verification failed',
                },
              });
            }, 1100);
          }
        },
        modal: {
          ondismiss: () => {
            setAnimState('CANCELLED');
            setTimeout(() => {
              setAnimState('IDLE');
              navigate('/payment/failed', {
                state: {
                  orderNumber: createdOrder.orderNumber,
                  reason: 'Payment cancelled before completion.',
                },
              });
            }, 900);
          },
        },
      });
      checkout.open();
    } catch (err) {
      setAnimState('IDLE');
      if (err instanceof ApiError && err.code === 'PRICE_CHANGED') {
        await fetchCart(orderType);
        setError(
          err.message ||
            'Menu prices changed while you were checking out. Please review the updated total and try again.',
        );
      } else {
        setError(err instanceof Error ? err.message : 'Checkout failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoPay = async (outcome: 'SUCCESS' | 'FAIL') => {
    if (!demoModal) return;
    setSubmitting(true);
    setError(null);
    const current = demoModal;
    setDemoModal(null);
    setAnimState('VERIFYING');
    try {
      const res = await api<{ order: Order }>('/api/payments/demo-confirm', {
        method: 'POST',
        body: JSON.stringify({
          orderId: current.order.id,
          razorpayOrderId: current.razorpayOrderId,
          method: demoMethod,
          outcome,
        }),
      });
      setAnimState('IDLE');
      sessionStorage.removeItem('plaza_pending_order_id');
      await clearCart();
      navigate('/payment/success', {
        state: { order: res.order, isDemo: true },
      });
    } catch (err) {
      setAnimState('FAILED');
      setTimeout(() => {
        setAnimState('IDLE');
        navigate('/payment/failed', {
          state: {
            orderNumber: current.order.orderNumber,
            reason: err instanceof Error ? err.message : 'Sandbox payment failed / cancelled',
          },
        });
      }, 1100);
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-coffee px-4 pt-20 text-center">
        <h1 className="font-serif text-4xl text-warmwhite">Your cart is empty</h1>
        <p className="mt-2 text-sm text-mutedgrey">Add your favourite dishes to begin checkout.</p>
        <button type="button" onClick={() => navigate('/menu')} className="btn-primary mt-6">
          Explore Menu
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-coffee pb-24 pt-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-caramel">
          Secure Checkout
        </p>
        <h1 className="mt-2 font-serif text-5xl text-warmwhite">Complete Your Order</h1>

        {payConfig?.demoPaymentMode && (
          <div className="mt-5 flex items-center gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              <strong>Sandbox Demo Mode active:</strong> Add <code>RAZORPAY_KEY_ID</code> and{' '}
              <code>RAZORPAY_KEY_SECRET</code> to <code>.env</code> for live Razorpay Standard
              Checkout. No real money is charged in sandbox mode.
            </span>
          </div>
        )}

        {(hasPriceChanges || hasUnavailableItems) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
            <span>
              {hasUnavailableItems
                ? 'One or more items in your cart are sold out and excluded from totals.'
                : 'Menu prices updated since these items were added. Totals already reflect live prices.'}
            </span>
            <button
              type="button"
              onClick={() => acknowledgePrices()}
              className="shrink-0 rounded-full bg-amber-400 px-3.5 py-1.5 font-semibold text-coffee"
            >
              Confirm Updated Cart
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Left Form */}
          <div className="space-y-6 lg:col-span-7">
            {/* Fulfillment */}
            <div className="card-surface p-6">
              <h2 className="font-serif text-2xl text-warmwhite">Fulfillment Method</h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOrderType('DELIVERY')}
                  className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                    orderType === 'DELIVERY'
                      ? 'border-caramel bg-caramel/15 text-warmwhite'
                      : 'border-cream/15 bg-coffee/50 text-cream/80'
                  }`}
                >
                  <Truck className="h-5 w-5 text-caramel" />
                  <div>
                    <p className="text-sm font-semibold">Home Delivery</p>
                    <p className="text-[11px] text-mutedgrey">25–35 mins</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType('PICKUP')}
                  className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                    orderType === 'PICKUP'
                      ? 'border-caramel bg-caramel/15 text-warmwhite'
                      : 'border-cream/15 bg-coffee/50 text-cream/80'
                  }`}
                >
                  <Store className="h-5 w-5 text-caramel" />
                  <div>
                    <p className="text-sm font-semibold">Pickup / Takeaway</p>
                    <p className="text-[11px] text-mutedgrey">Ready in 15–20 mins</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Customer Details */}
            <div className="card-surface p-6">
              <h2 className="font-serif text-2xl text-warmwhite">Contact Details</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs text-mutedgrey">Full Name *</label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ananya Sharma"
                    className="input-field mt-1.5"
                  />
                </div>
                <div>
                  <label className="text-xs text-mutedgrey">Phone Number *</label>
                  <input
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98200 33333"
                    className="input-field mt-1.5"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs text-mutedgrey">Email Address *</label>
                  <input
                    required
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input-field mt-1.5"
                  />
                </div>
              </div>
            </div>

            {/* Address */}
            {orderType === 'DELIVERY' && (
              <div className="card-surface p-6">
                <h2 className="flex items-center gap-2 font-serif text-2xl text-warmwhite">
                  <MapPin className="h-5 w-5 text-caramel" />
                  Delivery Address
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="text-xs text-mutedgrey">House / Flat Number *</label>
                    <input
                      required
                      value={houseNumber}
                      onChange={(e) => setHouseNumber(e.target.value)}
                      placeholder="402, Sea Breeze Heights"
                      className="input-field mt-1.5"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs text-mutedgrey">Street / Area *</label>
                    <input
                      required
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="Pali Hill, Bandra West"
                      className="input-field mt-1.5"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-mutedgrey">Landmark</label>
                    <input
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="Near Pali Naka"
                      className="input-field mt-1.5"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-mutedgrey">Pincode *</label>
                    <input
                      required
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="400050"
                      className="input-field mt-1.5"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-mutedgrey">City</label>
                    <input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="input-field mt-1.5"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-mutedgrey">Delivery Instructions</label>
                    <input
                      value={deliveryInstructions}
                      onChange={(e) => setDeliveryInstructions(e.target.value)}
                      placeholder="Ring bell twice"
                      className="input-field mt-1.5"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Payment Method */}
            <div className="card-surface p-6">
              <h2 className="font-serif text-2xl text-warmwhite">Payment Method</h2>
              <div className="mt-4 space-y-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('RAZORPAY')}
                  className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                    paymentMethod === 'RAZORPAY'
                      ? 'border-caramel bg-caramel/15 text-warmwhite'
                      : 'border-cream/15 bg-coffee/50 text-cream/80'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <CreditCard className="h-5 w-5 text-caramel" />
                    <div>
                      <p className="text-sm font-semibold">
                        Razorpay Online Payment (UPI, Cards, Net Banking, Wallets)
                      </p>
                      <p className="text-[11px] text-mutedgrey">
                        Server-side order creation & HMAC signature verification
                      </p>
                    </div>
                  </div>
                  {paymentMethod === 'RAZORPAY' && (
                    <CheckCircle2 className="h-5 w-5 text-caramel" />
                  )}
                </button>

                {payConfig?.codEnabled !== false && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('COD')}
                    className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                      paymentMethod === 'COD'
                        ? 'border-caramel bg-caramel/15 text-warmwhite'
                        : 'border-cream/15 bg-coffee/50 text-cream/80'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Wallet className="h-5 w-5 text-caramel" />
                      <div>
                        <p className="text-sm font-semibold">Cash on Delivery</p>
                        <p className="text-[11px] text-mutedgrey">Pay when your order arrives</p>
                      </div>
                    </div>
                    {paymentMethod === 'COD' && (
                      <CheckCircle2 className="h-5 w-5 text-caramel" />
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Summary */}
          <div className="lg:col-span-5">
            <div className="card-surface sticky top-28 p-6">
              <h2 className="font-serif text-2xl text-warmwhite">Order Summary</h2>
              <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.productImage}
                        alt={item.productName}
                        className="h-12 w-12 rounded-xl object-cover"
                      />
                      <div>
                        <p className="font-medium text-warmwhite">
                          {item.productName} × {item.quantity}
                        </p>
                        <p className="text-[11px] text-mutedgrey">
                          {item.selectedVariant || 'Standard'}
                        </p>
                      </div>
                    </div>
                    <span className="font-medium text-cream">{formatINR(item.lineTotal)}</span>
                  </div>
                ))}
              </div>

              <div className="mt-6 space-y-2 border-t border-cream/10 pt-4 text-sm text-mutedgrey">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="text-cream">{formatINR(totals.subtotal)}</span>
                </div>
                {totals.discount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Coupon ({totals.appliedCoupon})</span>
                    <span>-{formatINR(totals.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Taxes (GST)</span>
                  <span className="text-cream">{formatINR(totals.tax)}</span>
                </div>
                {orderType === 'DELIVERY' && (
                  <div className="flex justify-between">
                    <span>Delivery Fee</span>
                    <span className="text-cream">
                      {totals.deliveryCharge === 0 ? 'FREE' : formatINR(totals.deliveryCharge)}
                    </span>
                  </div>
                )}
                <div className="mt-3 flex justify-between border-t border-cream/10 pt-3 text-lg font-semibold text-warmwhite">
                  <span>Grand Total</span>
                  <span className="text-caramel">{formatINR(totals.totalAmount)}</span>
                </div>
              </div>

              {error && (
                <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary mt-6 w-full py-3.5"
              >
                <Lock className="h-4 w-4" />
                {submitting
                  ? 'Processing...'
                  : paymentMethod === 'COD'
                    ? `Place Order • ${formatINR(totals.totalAmount)}`
                    : `Pay Securely • ${formatINR(totals.totalAmount)}`}
              </button>
              <p className="mt-3 text-center text-[11px] text-mutedgrey">
                Merchant displayed as <strong>FOOD PLAZA</strong> • 256-bit encrypted checkout
              </p>
            </div>
          </div>
        </form>
      </div>

      {/* Sandbox Razorpay Modal */}
      {demoModal && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl border border-caramel/40 bg-espresso p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setDemoModal(null)}
              className="absolute right-4 top-4 text-mutedgrey hover:text-cream"
            >
              <X className="h-5 w-5" />
            </button>
            <span className="rounded-full bg-amber-500/20 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-300">
              Razorpay Sandbox Demo
            </span>
            <h3 className="mt-3 font-serif text-3xl text-warmwhite">FOOD PLAZA</h3>
            <p className="text-xs text-mutedgrey">
              Order {demoModal.order.orderNumber} • Amount{' '}
              <strong className="text-caramel">{formatINR(demoModal.order.totalAmount)}</strong>
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2">
              {(['UPI', 'CARD', 'NETBANKING', 'WALLET'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDemoMethod(m)}
                  className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                    demoMethod === m
                      ? 'border-caramel bg-caramel/20 text-warmwhite'
                      : 'border-cream/15 text-cream/75'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoPay('SUCCESS')}
                className="btn-primary flex-1 text-xs"
              >
                Simulate Success
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoPay('FAIL')}
                className="btn-outline flex-1 border-rose-500/40 text-xs text-rose-300 hover:bg-rose-500/10"
              >
                Simulate Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      <PaymentOverlay state={animState} />
    </div>
  );
};
