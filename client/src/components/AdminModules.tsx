import React, { useState } from 'react';
import { Bell, Check, MessageSquare, Package, Plus, Shield, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';

export interface FloorTable {
  id: string;
  tableNumber: string;
  name: string;
  capacity: number;
  zone: string;
  isActive: boolean;
  floorStatus: 'AVAILABLE' | 'RESERVED' | 'OCCUPIED' | 'UNAVAILABLE';
}

export interface InventoryItem {
  id: string;
  name: string;
  unit: string;
  quantity: number;
  lowStockThreshold: number;
  supplier: string;
  lastUpdated: string;
}

export interface AdminReview {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
  adminReply?: string;
  flagged?: boolean;
}

export interface ActivityLog {
  id: string;
  adminEmail: string;
  action: string;
  target: string;
  details?: string;
  createdAt: string;
}

export interface SiteContent {
  heroLabel: string;
  heroHeading: string;
  heroSubheading: string;
  promoBanner: string;
  aboutStory: string;
  instagramUrl: string;
  twitterUrl: string;
}

export interface AdminNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  createdAt: string;
}

const FLOOR_COLORS = {
  AVAILABLE: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300',
  RESERVED: 'border-rose-500/50 bg-rose-500/10 text-rose-300',
  OCCUPIED: 'border-amber-500/50 bg-amber-500/10 text-amber-300',
  UNAVAILABLE: 'border-zinc-500/40 bg-zinc-500/10 text-zinc-400',
};

export const TablesFloorPlanModule: React.FC<{
  tables: FloorTable[];
  onRefresh: () => void;
}> = ({ tables, onRefresh }) => {
  const [form, setForm] = useState({ tableNumber: '', name: '', capacity: '4', zone: 'Main Hall' });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await api('/api/admin/tables', {
      method: 'POST',
      body: JSON.stringify({ ...form, capacity: Number(form.capacity) }),
    });
    setForm({ tableNumber: '', name: '', capacity: '4', zone: 'Main Hall' });
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3 text-xs">
        <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-emerald-300">● Available</span>
        <span className="rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-1 text-rose-300">● Reserved</span>
        <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-amber-300">● Occupied</span>
        <span className="rounded-full border border-zinc-500/40 bg-zinc-500/10 px-3 py-1 text-zinc-400">● Cleaning / Unavailable</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tables.map((t) => (
          <div key={t.id} className={`rounded-2xl border p-5 ${FLOOR_COLORS[t.floorStatus]}`}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-bold">{t.tableNumber}</span>
              <span className="text-[10px] font-semibold uppercase tracking-wider">{t.floorStatus}</span>
            </div>
            <p className="mt-2 font-serif text-2xl text-warmwhite">{t.name}</p>
            <p className="text-xs opacity-80">{t.capacity} seats · {t.zone}</p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await api(`/api/admin/tables/${t.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ isActive: !t.isActive }),
                  });
                  onRefresh();
                }}
                className="rounded-full border border-current px-3 py-1 text-[10px] font-semibold"
              >
                {t.isActive ? 'Set Cleaning' : 'Mark Ready'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await api(`/api/admin/tables/${t.id}`, { method: 'DELETE' });
                  onRefresh();
                }}
                className="ml-auto text-rose-300 hover:text-rose-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleAdd} className="card-surface grid gap-3 p-5 sm:grid-cols-5">
        <input required placeholder="No. (T9)" value={form.tableNumber} onChange={(e) => setForm({ ...form, tableNumber: e.target.value })} className="input-field" />
        <input required placeholder="Table Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
        <input type="number" min={1} placeholder="Seats" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className="input-field" />
        <input placeholder="Zone" value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} className="input-field" />
        <button type="submit" className="btn-primary py-2.5 text-xs"><Plus className="h-4 w-4" /> Add Table</button>
      </form>
    </div>
  );
};

export const InventoryModule: React.FC<{
  inventory: InventoryItem[];
  onRefresh: () => void;
}> = ({ inventory, onRefresh }) => {
  const [form, setForm] = useState({ name: '', unit: 'kg', quantity: '10', lowStockThreshold: '5', supplier: '' });

  const adjust = async (id: string, delta: number) => {
    await api(`/api/admin/inventory/${id}`, { method: 'PATCH', body: JSON.stringify({ delta }) });
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="card-surface overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-cream/10 text-xs uppercase text-mutedgrey">
            <tr>
              <th className="p-4">Ingredient</th>
              <th className="p-4">Supplier</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Status</th>
              <th className="p-4">Adjust</th>
            </tr>
          </thead>
          <tbody>
            {inventory.map((i) => {
              const low = i.quantity <= i.lowStockThreshold;
              return (
                <tr key={i.id} className="border-b border-cream/5">
                  <td className="p-4 font-medium text-warmwhite">{i.name}</td>
                  <td className="p-4 text-xs text-mutedgrey">{i.supplier}</td>
                  <td className="p-4 font-semibold text-caramel">{i.quantity} {i.unit}</td>
                  <td className="p-4">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${low ? 'bg-rose-500/15 text-rose-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                      {low ? 'Low Stock' : 'Healthy'}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => adjust(i.id, -1)} className="rounded-lg border border-cream/20 px-2.5 py-1 text-xs">-1</button>
                      <button type="button" onClick={() => adjust(i.id, 5)} className="rounded-lg bg-caramel px-2.5 py-1 text-xs font-semibold text-coffee">+5</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await api('/api/admin/inventory', {
            method: 'POST',
            body: JSON.stringify({ ...form, quantity: Number(form.quantity), lowStockThreshold: Number(form.lowStockThreshold) }),
          });
          setForm({ name: '', unit: 'kg', quantity: '10', lowStockThreshold: '5', supplier: '' });
          onRefresh();
        }}
        className="card-surface grid gap-3 p-5 sm:grid-cols-6"
      >
        <input required placeholder="Ingredient Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field sm:col-span-2" />
        <input placeholder="Unit (kg/L/pcs)" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="input-field" />
        <input type="number" placeholder="Qty" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="input-field" />
        <input placeholder="Supplier" value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} className="input-field" />
        <button type="submit" className="btn-primary py-2.5 text-xs"><Package className="h-4 w-4" /> Add</button>
      </form>
    </div>
  );
};

export const ReviewsModule: React.FC<{
  reviews: AdminReview[];
  onRefresh: () => void;
}> = ({ reviews, onRefresh }) => {
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  return (
    <div className="space-y-4">
      {reviews.map((r) => (
        <div key={r.id} className="card-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-serif text-xl text-warmwhite">{r.authorName}</p>
              <p className="text-xs text-caramel">{'★'.repeat(r.rating)} · {formatDateTime(r.createdAt)}</p>
            </div>
            {r.flagged && <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[10px] text-rose-300">Flagged</span>}
          </div>
          <p className="mt-2 text-sm text-cream/85">“{r.comment}”</p>
          {r.adminReply && (
            <p className="mt-2 rounded-xl border border-caramel/25 bg-coffee/70 p-3 text-xs text-caramel">
              <strong>Food Plaza Reply:</strong> {r.adminReply}
            </p>
          )}
          <div className="mt-3 flex gap-2">
            <input
              placeholder="Write reply..."
              value={replyMap[r.id] || ''}
              onChange={(e) => setReplyMap({ ...replyMap, [r.id]: e.target.value })}
              className="input-field py-2 text-xs"
            />
            <button
              type="button"
              onClick={async () => {
                if (!replyMap[r.id]) return;
                await api(`/api/admin/reviews/${r.id}`, { method: 'PATCH', body: JSON.stringify({ adminReply: replyMap[r.id] }) });
                setReplyMap({ ...replyMap, [r.id]: '' });
                onRefresh();
              }}
              className="btn-primary px-4 py-2 text-xs"
            >
              <MessageSquare className="h-3.5 w-3.5" /> Reply
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export const StaffRolesModule: React.FC<{
  staff: Array<{ id: string; fullName: string; email: string; role: string }>;
  onRefresh: () => void;
}> = ({ staff, onRefresh }) => {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'ADMIN',
  });
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      await api('/api/admin/staff', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({ fullName: '', email: '', phone: '', password: '', role: 'ADMIN' });
      onRefresh();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to add staff');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      <form onSubmit={handleAdd} className="card-surface space-y-3 self-start p-6 xl:sticky xl:top-6 xl:col-span-4">
        <h3 className="flex items-center gap-2 font-serif text-2xl text-warmwhite">
          <Plus className="h-5 w-5 text-caramel" /> Add Staff Member
        </h3>
        <input
          required
          placeholder="Full Name"
          value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          className="input-field"
        />
        <input
          required
          type="email"
          placeholder="Email Address"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="input-field"
        />
        <input
          placeholder="Phone (optional)"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="input-field"
        />
        <input
          required
          type="password"
          placeholder="Password (6+ chars)"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="input-field"
        />
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          className="input-field"
        >
          <option value="ADMIN">Admin / Manager</option>
          <option value="DELIVERY">Delivery Staff</option>
        </select>
        {err && <p className="text-xs text-rose-400">{err}</p>}
        <button type="submit" disabled={saving} className="btn-primary w-full">
          {saving ? 'Adding...' : 'Add Staff'}
        </button>
      </form>

      <div className="grid gap-4 self-start sm:grid-cols-2 xl:col-span-8">
        {staff.map((u) => (
          <div key={u.id} className="card-surface p-5">
            <div className="flex items-center gap-2 text-caramel">
              <Shield className="h-4 w-4" />
              <span className="text-[11px] font-bold uppercase tracking-wider">{u.role}</span>
            </div>
            <p className="mt-2 font-serif text-2xl text-warmwhite">{u.fullName}</p>
            <p className="text-xs text-mutedgrey">{u.email}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const NotificationsModule: React.FC<{ notifications: AdminNotification[] }> = ({ notifications }) => (
  <div className="space-y-3">
    {notifications.length === 0 ? (
      <div className="card-surface p-10 text-center text-sm text-mutedgrey">All caught up — no pending alerts.</div>
    ) : (
      notifications.map((n) => (
        <div key={n.id} className="card-surface flex items-start gap-3 p-4">
          <Bell className={`mt-0.5 h-4 w-4 ${n.type === 'INVENTORY' ? 'text-rose-400' : 'text-caramel'}`} />
          <div>
            <p className="text-sm font-semibold text-warmwhite">{n.title}</p>
            <p className="text-xs text-mutedgrey">{n.message}</p>
          </div>
        </div>
      ))
    )}
  </div>
);

export const ContentModule: React.FC<{
  content: SiteContent | null;
  onRefresh: () => void;
}> = ({ content, onRefresh }) => {
  const [draft, setDraft] = useState<SiteContent | null>(content);
  const [saved, setSaved] = useState(false);

  if (!draft) return <div className="card-surface p-6 text-sm text-mutedgrey">Loading content...</div>;

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        await api('/api/admin/content', { method: 'PUT', body: JSON.stringify(draft) });
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
        onRefresh();
      }}
      className="card-surface max-w-2xl space-y-4 p-6"
    >
      <h3 className="font-serif text-2xl text-warmwhite">Website Content</h3>
      <input value={draft.heroLabel} onChange={(e) => setDraft({ ...draft, heroLabel: e.target.value })} className="input-field" placeholder="Hero Label" />
      <input value={draft.heroHeading} onChange={(e) => setDraft({ ...draft, heroHeading: e.target.value })} className="input-field" placeholder="Hero Heading" />
      <textarea rows={2} value={draft.heroSubheading} onChange={(e) => setDraft({ ...draft, heroSubheading: e.target.value })} className="input-field" placeholder="Hero Subheading" />
      <input value={draft.promoBanner} onChange={(e) => setDraft({ ...draft, promoBanner: e.target.value })} className="input-field" placeholder="Promo Banner" />
      <textarea rows={3} value={draft.aboutStory} onChange={(e) => setDraft({ ...draft, aboutStory: e.target.value })} className="input-field" placeholder="About Cafe Story" />
      <button type="submit" className="btn-primary">
        {saved ? <><Check className="h-4 w-4" /> Saved</> : 'Publish Changes'}
      </button>
    </form>
  );
};

export const ActivityLogsModule: React.FC<{ logs: ActivityLog[] }> = ({ logs }) => (
  <div className="card-surface overflow-x-auto">
    <table className="w-full text-left text-xs">
      <thead className="border-b border-cream/10 uppercase text-mutedgrey">
        <tr>
          <th className="p-4">Time</th>
          <th className="p-4">Admin</th>
          <th className="p-4">Action</th>
          <th className="p-4">Target</th>
          <th className="p-4">Details</th>
        </tr>
      </thead>
      <tbody>
        {logs.map((l) => (
          <tr key={l.id} className="border-b border-cream/5">
            <td className="p-4 text-mutedgrey">{formatDateTime(l.createdAt)}</td>
            <td className="p-4 text-cream">{l.adminEmail}</td>
            <td className="p-4 font-mono text-caramel">{l.action}</td>
            <td className="p-4 text-warmwhite">{l.target}</td>
            <td className="p-4 text-mutedgrey">{l.details || '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
