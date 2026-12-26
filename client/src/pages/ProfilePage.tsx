import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatDateTime, formatINR, getStatusLabel } from '../lib/format';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import type { Address, Order, Product } from '../types';

export const ProfilePage: React.FC = () => {
  const { user, logout, init } = useAuthStore();
  const fetchCart = useCartStore((s) => s.fetchCart);
  const setCartOpen = useCartStore((s) => s.setOpen);
  const navigate = useNavigate();

  const [tab, setTab] = useState<'orders' | 'addresses' | 'favourites' | 'info'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [favourites, setFavourites] = useState<Product[]>([]);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    houseNumber: '',
    street: '',
    landmark: '',
    city: 'Mumbai',
    pincode: '400050',
  });
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    setFullName(user.fullName);
    setPhone(user.phone || '');
    api<{ orders: Order[] }>('/api/orders/my').then((r) => setOrders(r.orders)).catch(() => {});
    api<{ addresses: Address[] }>('/api/profile/addresses')
      .then((r) => setAddresses(r.addresses))
      .catch(() => {});
    api<{ favourites: Product[] }>('/api/profile/favourites')
      .then((r) => setFavourites(r.favourites))
      .catch(() => {});
  }, [user, navigate]);

  const handleReorder = async (orderId: string) => {
    await api(`/api/orders/${orderId}/reorder`, { method: 'POST' });
    await fetchCart();
    setCartOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await api('/api/profile', {
      method: 'PUT',
      body: JSON.stringify({ fullName, phone }),
    });
    await init();
    setMsg('Profile updated successfully.');
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api<{ address: Address }>('/api/profile/addresses', {
      method: 'POST',
      body: JSON.stringify({ ...newAddr, isDefault: addresses.length === 0 }),
    });
    setAddresses((prev) => [...prev, res.address]);
    setNewAddr({
      label: 'Work',
      fullName: '',
      phone: '',
      houseNumber: '',
      street: '',
      landmark: '',
      city: 'Mumbai',
      pincode: '400050',
    });
  };

  const handleDeleteAddress = async (id: string) => {
    await api(`/api/profile/addresses/${id}`, { method: 'DELETE' });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-coffee pb-24 pt-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cream/10 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-caramel">
              Customer Account
            </p>
            <h1 className="mt-1 font-serif text-4xl text-warmwhite sm:text-5xl">
              Hello, {user.fullName}
            </h1>
            <p className="text-sm text-mutedgrey">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="btn-outline py-2.5 text-xs"
          >
            <LogOut className="h-3.5 w-3.5" /> Logout
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { id: 'orders', label: 'Order History', icon: Package },
            { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
            { id: 'favourites', label: 'Favourites', icon: Heart },
            { id: 'info', label: 'Personal Info', icon: UserIcon },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-caramel text-coffee'
                  : 'border border-cream/15 bg-espresso/50 text-cream/80 hover:border-caramel'
              }`}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {tab === 'orders' && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="card-surface p-12 text-center">
                  <p className="font-serif text-2xl text-warmwhite">No orders yet</p>
                  <Link to="/menu" className="btn-primary mt-4">
                    Order Now
                  </Link>
                </div>
              ) : (
                orders.map((o) => (
                  <div key={o.id} className="card-surface p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-base font-semibold text-warmwhite">
                          {o.orderNumber}
                        </p>
                        <p className="text-xs text-mutedgrey">{formatDateTime(o.createdAt)}</p>
                      </div>
                      <span className="rounded-full bg-caramel/15 px-3 py-1 text-xs font-semibold text-caramel">
                        {getStatusLabel(o.status)}
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-cream/85">
                      {o.items.map((i) => `${i.productName} × ${i.quantity}`).join(', ')}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-cream/10 pt-4">
                      <span className="text-base font-semibold text-caramel">
                        {formatINR(o.totalAmount)} ({o.paymentStatus})
                      </span>
                      <div className="flex gap-2">
                        <Link
                          to={`/track/${o.orderNumber}`}
                          className="btn-outline px-4 py-2 text-xs"
                        >
                          Track Order
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleReorder(o.id)}
                          className="btn-primary px-4 py-2 text-xs"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Reorder
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'addresses' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-4">
                {addresses.map((a) => (
                  <div key={a.id} className="card-surface flex items-start justify-between p-5">
                    <div>
                      <span className="rounded-full bg-caramel/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-caramel">
                        {a.label}
                      </span>
                      <p className="mt-2 text-sm font-semibold text-warmwhite">{a.fullName}</p>
                      <p className="text-xs text-mutedgrey">
                        {a.houseNumber}, {a.street}, {a.city} – {a.pincode}
                      </p>
                      <p className="mt-1 text-xs text-cream/75">{a.phone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(a.id)}
                      className="text-mutedgrey hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddAddress} className="card-surface space-y-3 p-6">
                <h3 className="flex items-center gap-2 font-serif text-2xl text-warmwhite">
                  <Plus className="h-5 w-5 text-caramel" /> Add New Address
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Label (Home/Work)"
                    value={newAddr.label}
                    onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                    className="input-field"
                  />
                  <input
                    required
                    placeholder="Full Name"
                    value={newAddr.fullName}
                    onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })}
                    className="input-field"
                  />
                  <input
                    required
                    placeholder="Phone"
                    value={newAddr.phone}
                    onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                    className="input-field"
                  />
                  <input
                    required
                    placeholder="Pincode"
                    value={newAddr.pincode}
                    onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                    className="input-field"
                  />
                </div>
                <input
                  required
                  placeholder="House / Flat Number"
                  value={newAddr.houseNumber}
                  onChange={(e) => setNewAddr({ ...newAddr, houseNumber: e.target.value })}
                  className="input-field"
                />
                <input
                  required
                  placeholder="Street / Area"
                  value={newAddr.street}
                  onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })}
                  className="input-field"
                />
                <button type="submit" className="btn-primary w-full">
                  Save Address
                </button>
              </form>
            </div>
          )}

          {tab === 'favourites' && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {favourites.length === 0 ? (
                <p className="text-sm text-mutedgrey">You haven’t saved any favourites yet.</p>
              ) : (
                favourites.map((p) => (
                  <Link
                    key={p.id}
                    to="/menu"
                    className="card-surface flex items-center gap-4 p-4 hover:border-caramel/40"
                  >
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="h-16 w-16 rounded-xl object-cover"
                    />
                    <div>
                      <p className="font-serif text-xl text-warmwhite">{p.name}</p>
                      <p className="text-xs text-caramel">{formatINR(p.price)}</p>
                    </div>
                  </Link>
                ))
              )}
            </div>
          )}

          {tab === 'info' && (
            <form onSubmit={handleSaveProfile} className="card-surface max-w-lg space-y-4 p-6">
              <h3 className="font-serif text-2xl text-warmwhite">Personal Information</h3>
              <div>
                <label className="text-xs text-mutedgrey">Full Name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="text-xs text-mutedgrey">Phone Number</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              {msg && <p className="text-xs text-emerald-400">{msg}</p>}
              <button type="submit" className="btn-primary">
                Save Changes
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
