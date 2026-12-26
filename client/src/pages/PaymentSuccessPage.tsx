import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, Navigation, Receipt } from 'lucide-react';
import { api } from '../lib/api';
import { formatDateTime, formatINR } from '../lib/format';
import type { Order } from '../types';
import { OrderConfirmation3D } from '../components/OrderConfirmation3D';

export const PaymentSuccessPage: React.FC = () => {
  const { orderNumber } = useParams();
  const location = useLocation();
  const state = location.state as { order?: Order; isDemo?: boolean } | null;
  const [order, setOrder] = useState<Order | null>(state?.order || null);
  const [playAnimation, setPlayAnimation] = useState(true);
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    if (!order && orderNumber) {
      api<{ order: Order }>(`/api/orders/${orderNumber}/track`)
        .then((res) => setOrder(res.order))
        .catch(() => {});
    }
  }, [order, orderNumber]);

  // Only show the success 3D scene for verified orders
  useEffect(() => {
    if (!order) return;
    const verified =
      order.paymentStatus === 'PAID' ||
      order.paymentStatus === 'COD_PENDING';
    setPlayAnimation(verified);
  }, [order]);

  return (
    <div className="min-h-screen bg-radial-espresso px-4 pb-24 pt-20 sm:pt-24">
      <div className="mx-auto max-w-4xl text-center">
        {/* Cinematic 3D Bag -> Food Pop -> Golden Ring -> Checkmark Scene */}
        {playAnimation && (
          <div className="mx-auto mb-2 max-w-2xl">
            <OrderConfirmation3D key={animKey} />
          </div>
        )}

        <motion.div
          initial={{ opacity: 0.15, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-xl"
        >
          {playAnimation && (
            <button
              type="button"
              onClick={() => setAnimKey((k) => k + 1)}
              className="mb-3 rounded-full border border-caramel/35 bg-espresso/60 px-4 py-1 text-[11px] font-medium text-caramel transition hover:border-caramel hover:bg-caramel/15"
            >
              ↻ Replay 3D Animation
            </button>
          )}
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-caramel">
            PLAZA CAFE {state?.isDemo ? '· Sandbox Verified' : ''}
          </p>
          <h1 className="mt-2 font-serif text-5xl font-medium text-warmwhite sm:text-6xl">
            ORDER PLACED!
          </h1>
          <p className="mt-2 text-base text-cream/80">
            Your cravings are officially on their way.
          </p>

          {/* Dynamic Order Summary Receipt */}
          {order && (
            <div className="mt-8 space-y-3 rounded-3xl border border-caramel/30 bg-[#170f0b]/90 p-6 text-left shadow-2xl backdrop-blur">
              <div className="flex items-center justify-between border-b border-cream/10 pb-3">
                <span className="flex items-center gap-2 font-serif text-2xl text-warmwhite">
                  <Receipt className="h-4 w-4 text-caramel" /> Order Details
                </span>
                <span className="font-mono text-sm font-semibold text-caramel">
                  {order.orderNumber}
                </span>
              </div>

              <div className="space-y-2 pt-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-mutedgrey">Order ID</span>
                  <span className="font-mono text-warmwhite">{order.orderNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-mutedgrey">Payment Status</span>
                  <span className="rounded-full bg-emerald-500/15 px-3 py-0.5 text-xs font-semibold text-emerald-300">
                    {order.paymentStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-mutedgrey">Amount</span>
                  <span className="font-semibold text-caramel">{formatINR(order.totalAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="flex items-center gap-1.5 text-mutedgrey">
                    <Clock className="h-3.5 w-3.5 text-caramel" /> Estimated Delivery
                  </span>
                  <span className="text-warmwhite">{formatDateTime(order.estimatedDeliveryAt)}</span>
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to={`/track-order/${order?.orderNumber || orderNumber || ''}`}
              className="btn-primary flex-1 py-3.5"
            >
              <Navigation className="h-4 w-4" />
              TRACK YOUR ORDER
            </Link>
            <Link to="/menu" className="btn-outline flex-1 py-3.5">
              CONTINUE EXPLORING
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
