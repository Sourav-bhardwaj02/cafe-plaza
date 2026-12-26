import React, { useEffect, useState } from 'react';
import { Bike, CheckCircle2, LogOut, MapPin, Navigation, Phone } from 'lucide-react';
import { api } from '../lib/api';
import { formatINR, getStatusLabel } from '../lib/format';
import { useAuthStore } from '../store/useAuthStore';
import type { Order, User } from '../types';

export const DeliveryPage: React.FC = () => {
  const { user, setSession, logout } = useAuthStore();
  const [loginEmail, setLoginEmail] = useState('delivery@plazacafe.in');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [gpsMsg, setGpsMsg] = useState<string | null>(null);

  const loadOrders = async () => {
    try {
      const res = await api<{ orders: Order[] }>('/api/delivery/orders');
      setOrders(res.orders);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (user && (user.role === 'DELIVERY' || user.role === 'ADMIN')) {
      loadOrders();
    }
  }, [user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    try {
      const res = await api<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPass, expectedRole: 'DELIVERY' }),
      });
      setSession(res.token, res.user);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  const updateStatus = async (orderId: string, status: 'OUT_FOR_DELIVERY' | 'DELIVERED') => {
    await api(`/api/delivery/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadOrders();
  };

  const shareLiveGPS = (orderId: string) => {
    setSharingId(orderId);
    if (!navigator.geolocation) {
      setGpsMsg('Geolocation is not supported in this browser.');
      setSharingId(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await api('/api/delivery/location', {
          method: 'POST',
          body: JSON.stringify({
            orderId,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            heading: pos.coords.heading || 0,
          }),
        });
        setGpsMsg(`Live GPS location sent for order (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`);
        setSharingId(null);
      },
      () => {
        setGpsMsg('Location permission denied — status-based tracking remains active.');
        setSharingId(null);
      },
    );
  };

  if (!user || (user.role !== 'DELIVERY' && user.role !== 'ADMIN')) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-radial-espresso px-4 pt-24">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-3xl border border-caramel/30 bg-[#1a110c] p-8 shadow-2xl"
        >
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-espresso text-caramel ring-1 ring-caramel/40">
            <Bike className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-center font-serif text-4xl text-warmwhite">Delivery Portal</h1>
          <p className="mt-1 text-center text-xs text-mutedgrey">
            Authorized delivery partner access only.
          </p>
          <div className="mt-6 space-y-4">
            <input
              required
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              className="input-field"
            />
            <input
              required
              type="password"
              value={loginPass}
              onChange={(e) => setLoginPass(e.target.value)}
              placeholder="Password"
              className="input-field"
            />
            {loginError && <p className="text-xs text-rose-400">{loginError}</p>}
            <button type="submit" className="btn-primary w-full">
              Sign In
            </button>
          </div>
          <p className="mt-5 text-center text-[11px] text-mutedgrey">
            Demo: delivery@plazacafe.in / Delivery@Plaza2026
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-coffee pb-20 pt-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cream/10 pb-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-caramel">
              Delivery Partner Workspace
            </p>
            <h1 className="font-serif text-4xl text-warmwhite">Assigned Deliveries</h1>
          </div>
          <button type="button" onClick={logout} className="btn-outline py-2 text-xs">
            <LogOut className="h-3.5 w-3.5" /> Logout
          </button>
        </div>

        {gpsMsg && (
          <div className="mt-4 rounded-xl border border-caramel/30 bg-caramel/10 px-4 py-2.5 text-xs text-warmwhite">
            {gpsMsg}
          </div>
        )}

        <div className="mt-8 space-y-5">
          {orders.map((o) => {
            const addr = o.deliveryAddress
              ? `${o.deliveryAddress.houseNumber}, ${o.deliveryAddress.street}, ${o.deliveryAddress.city} ${o.deliveryAddress.pincode}`
              : 'Pickup Order';
            return (
              <div key={o.id} className="card-surface p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-lg font-semibold text-warmwhite">
                      {o.orderNumber}
                    </p>
                    <p className="text-sm text-cream">{o.customerName}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-mutedgrey">
                      <MapPin className="h-3.5 w-3.5 text-caramel" /> {addr}
                    </p>
                  </div>
                  <span className="rounded-full bg-caramel/20 px-3 py-1 text-xs font-semibold text-caramel">
                    {getStatusLabel(o.status)}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-cream/10 pt-4">
                  <span className="text-sm font-semibold text-warmwhite">
                    {formatINR(o.totalAmount)} ({o.paymentMethod})
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`tel:${o.customerPhone}`}
                      className="btn-outline px-4 py-2 text-xs"
                    >
                      <Phone className="h-3.5 w-3.5" /> Call
                    </a>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-outline px-4 py-2 text-xs"
                    >
                      <Navigation className="h-3.5 w-3.5" /> Navigate
                    </a>
                    <button
                      type="button"
                      disabled={sharingId === o.id}
                      onClick={() => shareLiveGPS(o.id)}
                      className="btn-outline px-4 py-2 text-xs"
                    >
                      Share GPS
                    </button>
                    {o.status !== 'OUT_FOR_DELIVERY' && o.status !== 'DELIVERED' && (
                      <button
                        type="button"
                        onClick={() => updateStatus(o.id, 'OUT_FOR_DELIVERY')}
                        className="btn-primary px-4 py-2 text-xs"
                      >
                        Start Delivery
                      </button>
                    )}
                    {o.status === 'OUT_FOR_DELIVERY' && (
                      <button
                        type="button"
                        onClick={() => updateStatus(o.id, 'DELIVERED')}
                        className="btn-primary px-4 py-2 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Mark Delivered
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
