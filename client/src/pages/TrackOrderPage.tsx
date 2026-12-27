import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Bike, MapPin, Navigation, Phone, Search } from 'lucide-react';
import { api } from '../lib/api';
import { subscribeOrderEvents } from '../lib/realtime';
import { useAuthStore } from '../store/useAuthStore';
import { formatDateTime, formatINR, getStatusLabel } from '../lib/format';
import type { Order } from '../types';
import { OrderTimeline } from '../components/OrderTimeline';

interface TrackResponse {
  order: Order;
  deliveryPerson: {
    fullName: string;
    phone: string;
    vehicleType: string;
    vehicleNo: string;
  } | null;
  liveLocation: { lat: number; lng: number; recordedAt: string } | null;
  googleMapsEnabled: boolean;
}

export const TrackOrderPage: React.FC = () => {
  const { orderNumber } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [query, setQuery] = useState(orderNumber || '');
  const [data, setData] = useState<TrackResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadOrder = async (num: string) => {
    if (!num.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api<TrackResponse>(`/api/orders/${encodeURIComponent(num.trim())}/track`);
      setData(res);
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : 'Order not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orderNumber) {
      setQuery(orderNumber);
      loadOrder(orderNumber);
      return;
    }
    if (user) {
      api<{ orders: Order[] }>('/api/orders/my')
        .then((res) => {
          const latest = res.orders?.[0];
          if (latest) {
            setQuery(latest.orderNumber);
            loadOrder(latest.orderNumber);
          }
        })
        .catch(() => {});
    }
  }, [orderNumber, user]);

  // Real-time SSE updates for active tracked order (+ slow 30s safety fallback poll)
  const activeOrderId = data?.order?.id;
  const activeOrderNumber = data?.order?.orderNumber;
  useEffect(() => {
    if (!activeOrderId || !activeOrderNumber) return;
    const unsub = subscribeOrderEvents(activeOrderId, () => {
      loadOrder(activeOrderNumber);
    });
    const fallbackId = setInterval(() => loadOrder(activeOrderNumber), 30000);
    return () => {
      unsub();
      clearInterval(fallbackId);
    };
  }, [activeOrderId, activeOrderNumber]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/track/${encodeURIComponent(query.trim())}`);
  };

  return (
    <div className="min-h-screen bg-coffee pb-24 pt-28">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-caramel">
          Live Status Tracking
        </p>
        <h1 className="mt-2 font-serif text-5xl text-warmwhite">Track Your Order</h1>

        <form onSubmit={handleSearch} className="mt-6 flex max-w-lg gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-caramel" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Order ID (e.g. PLZ-2026-1002)"
              className="input-field rounded-full pl-11"
            />
          </div>
          <button type="submit" className="btn-primary">
            Track
          </button>
        </form>

        {error && (
          <div className="mt-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">
            {error}
          </div>
        )}

        {loading && !data && (
          <div className="mt-8 h-64 animate-pulse rounded-3xl bg-espresso/40" />
        )}

        {data && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            {/* Timeline */}
            <div className="card-surface p-6 sm:p-8 lg:col-span-7">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-cream/10 pb-4">
                <div>
                  <p className="text-xs uppercase tracking-widest text-mutedgrey">Order ID</p>
                  <p className="font-mono text-xl font-semibold text-warmwhite">
                    {data.order.orderNumber}
                  </p>
                </div>
                <span className="rounded-full bg-caramel/20 px-4 py-1.5 text-xs font-semibold text-caramel ring-1 ring-caramel/40">
                  {getStatusLabel(data.order.status)}
                </span>
              </div>

              <OrderTimeline
                currentStatus={data.order.status}
                history={data.order.statusHistory}
              />
            </div>

            {/* Right Info */}
            <div className="space-y-6 lg:col-span-5">
              {/* Delivery Partner / GPS Status */}
              <div className="card-surface p-6">
                <h3 className="flex items-center gap-2 font-serif text-2xl text-warmwhite">
                  <Navigation className="h-5 w-5 text-caramel" />
                  Delivery Updates
                </h3>
                <p className="mt-2 text-xs text-mutedgrey">
                  Estimated arrival:{' '}
                  <strong className="text-warmwhite">
                    {formatDateTime(data.order.estimatedDeliveryAt)}
                  </strong>
                </p>

                {data.deliveryPerson ? (
                  <div className="mt-4 rounded-2xl border border-cream/10 bg-coffee/70 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-espresso text-caramel">
                          <Bike className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-warmwhite">
                            {data.deliveryPerson.fullName}
                          </p>
                          <p className="text-[11px] text-mutedgrey">
                            {data.deliveryPerson.vehicleType} • {data.deliveryPerson.vehicleNo}
                          </p>
                        </div>
                      </div>
                      <a
                        href={`tel:${data.deliveryPerson.phone}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-caramel/40 text-caramel hover:bg-caramel hover:text-coffee"
                      >
                        <Phone className="h-4 w-4" />
                      </a>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-mutedgrey">
                    A delivery partner will be assigned as soon as your order is ready.
                  </p>
                )}

                {data.liveLocation ? (
                  <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                    Last GPS ping: {data.liveLocation.lat.toFixed(5)},{' '}
                    {data.liveLocation.lng.toFixed(5)} (
                    {formatDateTime(data.liveLocation.recordedAt)})
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-cream/10 bg-coffee/60 p-3 text-[11px] text-mutedgrey">
                    Real-time order status tracking active. Live GPS map pins appear automatically
                    when the delivery partner shares location during transit.
                  </div>
                )}
              </div>

              {/* Order Summary */}
              <div className="card-surface p-6">
                <h3 className="font-serif text-2xl text-warmwhite">Order Summary</h3>
                <div className="mt-4 space-y-2.5 text-sm">
                  {data.order.items.map((item) => (
                    <div key={item.id} className="flex justify-between">
                      <span className="text-cream/85">
                        {item.productName} × {item.quantity}
                      </span>
                      <span className="text-warmwhite">{formatINR(item.totalPrice)}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex justify-between border-t border-cream/10 pt-3 font-semibold text-warmwhite">
                  <span>Total ({data.order.paymentStatus})</span>
                  <span className="text-caramel">{formatINR(data.order.totalAmount)}</span>
                </div>

                {data.order.deliveryAddress && (
                  <div className="mt-4 flex items-start gap-2 border-t border-cream/10 pt-4 text-xs text-mutedgrey">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-caramel" />
                    <span>
                      {data.order.deliveryAddress.houseNumber}, {data.order.deliveryAddress.street},{' '}
                      {data.order.deliveryAddress.city} – {data.order.deliveryAddress.pincode}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
