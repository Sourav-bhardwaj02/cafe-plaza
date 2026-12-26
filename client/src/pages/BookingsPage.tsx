import React, { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock, MapPin, Minus, Plus, Users, XCircle } from 'lucide-react';
import { api } from '../lib/api';
import { formatINR } from '../lib/format';
import { useAuthStore } from '../store/useAuthStore';
import type { Product } from '../types';

interface TableOption {
  id: string;
  tableNumber: string;
  name: string;
  capacity: number;
  zone: string;
  available: boolean;
  reason: string;
}

interface Reservation {
  id: string;
  bookingCode: string;
  tableNumber: string;
  tableName: string;
  date: string;
  timeSlot: string;
  guests: number;
  status: string;
  customerName: string;
  preOrderItems?: Array<{ productId: string; name: string; quantity: number; price: number }>;
}

const SLOTS = ['09:00', '10:30', '12:00', '13:30', '15:00', '16:30', '18:00', '19:30', '21:00'];

export const BookingsPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const today = new Date().toISOString().slice(0, 10);

  const [date, setDate] = useState(today);
  const [timeSlot, setTimeSlot] = useState('19:30');
  const [guests, setGuests] = useState(2);
  const [tables, setTables] = useState<TableOption[]>([]);
  const [selectedTableId, setSelectedTableId] = useState('');
  const [loadingTables, setLoadingTables] = useState(false);

  const [menuItems, setMenuItems] = useState<Product[]>([]);
  const [preOrder, setPreOrder] = useState<Record<string, number>>({});

  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [specialRequests, setSpecialRequests] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Reservation | null>(null);
  const [myBookings, setMyBookings] = useState<Reservation[]>([]);

  const checkAvailability = async () => {
    setLoadingTables(true);
    setError(null);
    setSelectedTableId('');
    try {
      const res = await api<{ tables: TableOption[] }>(
        `/api/reservations/availability?date=${encodeURIComponent(date)}&time=${encodeURIComponent(timeSlot)}&guests=${guests}`,
      );
      setTables(res.tables);
    } catch (err) {
      setTables([]);
      setError(
        err instanceof Error
          ? `Could not load tables (${err.message}). Make sure the latest server is restarted on port 5000.`
          : 'Could not load tables. Restart the server on port 5000.',
      );
    } finally {
      setLoadingTables(false);
    }
  };

  useEffect(() => {
    checkAvailability();
  }, [date, timeSlot, guests]);

  useEffect(() => {
    api<{ products: Product[] }>('/api/menu/products?bestSeller=true')
      .then((r) => setMenuItems(r.products.slice(0, 6)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setCustomerName((v) => v || user.fullName);
      setCustomerPhone((v) => v || user.phone || '');
      setCustomerEmail((v) => v || user.email);
      api<{ reservations: Reservation[] }>('/api/reservations/my')
        .then((r) => setMyBookings(r.reservations))
        .catch(() => {});
    }
  }, [user]);

  const preOrderList = Object.entries(preOrder)
    .filter(([, q]) => q > 0)
    .map(([pid, qty]) => {
      const p = menuItems.find((m) => m.id === pid);
      return p ? { productId: p.id, name: p.name, quantity: qty, price: p.price } : null;
    })
    .filter(Boolean) as Array<{ productId: string; name: string; quantity: number; price: number }>;

  const preOrderTotal = preOrderList.reduce((s, i) => s + i.price * i.quantity, 0);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!selectedTableId) {
      setError('Please select an available table first.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api<{ reservation: Reservation }>('/api/reservations', {
        method: 'POST',
        body: JSON.stringify({
          tableId: selectedTableId,
          date,
          timeSlot,
          guests,
          customerName,
          customerPhone,
          customerEmail,
          specialRequests,
          preOrderItems: preOrderList,
        }),
      });
      setConfirmed(res.reservation);
      setMyBookings((prev) => [res.reservation, ...prev]);
      checkAvailability();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete booking');
    } finally {
      setSubmitting(false);
    }
  };

  const cancelBooking = async (id: string) => {
    await api(`/api/reservations/${id}/cancel`, { method: 'PATCH' });
    setMyBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status: 'CANCELLED' } : b)));
    checkAvailability();
  };

  return (
    <div className="min-h-screen bg-coffee pb-28 pt-24 sm:pt-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-caramel">
          Dine In · Table Reservations
        </p>
        <h1 className="mt-1 font-serif text-4xl text-warmwhite sm:text-5xl">
          Reserve Your Table
        </h1>
        <p className="mt-2 max-w-xl text-sm text-mutedgrey">
          Real-time table availability with double-booking protection. Optionally pre-order your
          favourites so they’re served right as you arrive.
        </p>

        {confirmed && (
          <div className="mt-6 rounded-3xl border border-emerald-500/40 bg-emerald-500/10 p-6">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
              <div>
                <h2 className="font-serif text-2xl text-warmwhite">
                  Table Reserved! ({confirmed.bookingCode})
                </h2>
                <p className="mt-1 text-sm text-cream/85">
                  {confirmed.tableName} ({confirmed.tableNumber}) • {confirmed.date} at{' '}
                  {confirmed.timeSlot} for {confirmed.guests} guest(s).
                </p>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleBook} className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            {/* Step 1: Date, Time & Guests */}
            <div className="card-surface p-5 sm:p-6">
              <h2 className="font-serif text-2xl text-warmwhite">1. Date, Time & Guests</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="flex items-center gap-1.5 text-xs text-mutedgrey">
                    <CalendarDays className="h-3.5 w-3.5 text-caramel" /> Date
                  </label>
                  <input
                    type="date"
                    min={today}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="input-field mt-1.5"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs text-mutedgrey">
                    <Users className="h-3.5 w-3.5 text-caramel" /> Guests
                  </label>
                  <select
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="input-field mt-1.5"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <label className="flex items-center gap-1.5 text-xs text-mutedgrey">
                  <Clock className="h-3.5 w-3.5 text-caramel" /> Arrival Time (90-min seating)
                </label>
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition ${
                        timeSlot === slot
                          ? 'border-caramel bg-caramel text-coffee'
                          : 'border-cream/15 bg-coffee/50 text-cream/85 hover:border-caramel/50'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Step 2: Live Table Availability */}
            <div className="card-surface p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-2xl text-warmwhite">2. Choose an Available Table</h2>
                <button
                  type="button"
                  onClick={checkAvailability}
                  className="text-xs font-medium text-caramel hover:underline"
                >
                  Refresh
                </button>
              </div>
              {loadingTables ? (
                <div className="mt-4 h-32 animate-pulse rounded-2xl bg-espresso/40" />
              ) : tables.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-200">
                  No tables loaded yet. Restart the server (`pkill -f "server/dist/index.js" && npm start`) and tap <strong>Refresh</strong>.
                </div>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {tables.map((t) => {
                    const selected = selectedTableId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={!t.available}
                        onClick={() => setSelectedTableId(t.id)}
                        className={`flex flex-col rounded-2xl border p-4 text-left transition ${
                          selected
                            ? 'border-caramel bg-caramel/15 text-warmwhite'
                            : t.available
                              ? 'border-cream/15 bg-coffee/50 text-cream hover:border-caramel/50'
                              : 'cursor-not-allowed border-cream/5 bg-coffee/25 text-mutedgrey opacity-50'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="font-mono text-xs font-bold text-caramel">
                            {t.tableNumber}
                          </span>
                          <span className="text-[10px] uppercase tracking-wider">
                            {t.available ? t.zone : t.reason}
                          </span>
                        </div>
                        <p className="mt-1 font-serif text-xl">{t.name}</p>
                        <p className="text-[11px] text-mutedgrey">Up to {t.capacity} guests</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 3: Optional Pre-order */}
            <div className="card-surface p-5 sm:p-6">
              <h2 className="font-serif text-2xl text-warmwhite">
                3. Optional Pre-Order Food
              </h2>
              <p className="text-xs text-mutedgrey">
                Skip this if you’d like to order after being seated.
              </p>
              <div className="mt-4 space-y-2.5">
                {menuItems.map((m) => {
                  const qty = preOrder[m.id] || 0;
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-cream/10 bg-coffee/50 p-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={m.imageUrl}
                          alt={m.name}
                          className="h-12 w-12 rounded-lg object-cover"
                        />
                        <div>
                          <p className="text-sm font-medium text-warmwhite">{m.name}</p>
                          <p className="text-xs text-caramel">{formatINR(m.price)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 rounded-full border border-cream/15 bg-coffee px-1.5 py-1">
                        <button
                          type="button"
                          onClick={() =>
                            setPreOrder((prev) => ({
                              ...prev,
                              [m.id]: Math.max(0, (prev[m.id] || 0) - 1),
                            }))
                          }
                          className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-espresso"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-4 text-center text-xs font-semibold">{qty}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setPreOrder((prev) => ({ ...prev, [m.id]: (prev[m.id] || 0) + 1 }))
                          }
                          className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-espresso"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Form: Guest Info & Confirm */}
          <div className="lg:col-span-5">
            <div className="card-surface sticky top-28 space-y-4 p-6">
              <h2 className="font-serif text-2xl text-warmwhite">Guest Details</h2>
              <input
                required
                placeholder="Full Name *"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="input-field"
              />
              <input
                required
                placeholder="Phone Number *"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="input-field"
              />
              <input
                required
                type="email"
                placeholder="Email Address *"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="input-field"
              />
              <textarea
                rows={2}
                placeholder="Special requests (birthday, quiet corner, high chair...)"
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                className="input-field"
              />

              {preOrderTotal > 0 && (
                <div className="rounded-xl border border-caramel/25 bg-coffee/70 p-3 text-xs">
                  <p className="font-semibold text-caramel">
                    Pre-Order Total (Pay at cafe): {formatINR(preOrderTotal)}
                  </p>
                </div>
              )}

              {error && (
                <p className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {error}
                </p>
              )}

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
                {submitting ? 'Reserving Table...' : 'Confirm Table Reservation'}
              </button>
              <p className="flex items-center justify-center gap-1.5 text-[11px] text-mutedgrey">
                <MapPin className="h-3.5 w-3.5 text-caramel" /> 14 Linking Road, Bandra West, Mumbai
              </p>
            </div>
          </div>
        </form>

        {/* My Bookings History */}
        {myBookings.length > 0 && (
          <div className="mt-14">
            <h2 className="font-serif text-3xl text-warmwhite">Your Reservations</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {myBookings.map((b) => (
                <div key={b.id} className="card-surface flex items-center justify-between p-5">
                  <div>
                    <p className="font-mono text-xs font-bold text-caramel">{b.bookingCode}</p>
                    <p className="font-serif text-xl text-warmwhite">{b.tableName}</p>
                    <p className="text-xs text-mutedgrey">
                      {b.date} · {b.timeSlot} · {b.guests} guest(s)
                    </p>
                    <span className="mt-1 inline-block rounded-full bg-caramel/15 px-2.5 py-0.5 text-[10px] font-semibold text-caramel">
                      {b.status}
                    </span>
                  </div>
                  {b.status === 'CONFIRMED' && (
                    <button
                      type="button"
                      onClick={() => cancelBooking(b.id)}
                      className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200"
                    >
                      <XCircle className="h-4 w-4" /> Cancel
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
