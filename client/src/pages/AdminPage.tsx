import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Bike,
  CalendarDays,
  ClipboardList,
  Coffee,
  CreditCard,
  Download,
  FileText,
  FolderTree,
  History,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  Search,
  Settings as SettingsIcon,
  Shield,
  Sliders,
  Table2,
  Tag,
  Trash2,
  UserCog,
  Users,
} from 'lucide-react';
import {
  ActivityLogsModule,
  ContentModule,
  InventoryModule,
  NotificationsModule,
  ReviewsModule,
  StaffRolesModule,
  TablesFloorPlanModule,
  type ActivityLog,
  type AdminNotification,
  type AdminReview,
  type FloorTable,
  type InventoryItem,
  type SiteContent,
} from '../components/AdminModules';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../lib/api';
import { subscribeAdminEvents } from '../lib/realtime';
import { formatDateTime, formatINR, getStatusLabel } from '../lib/format';
import { useAuthStore } from '../store/useAuthStore';
import type {
  Category,
  Coupon,
  CustomizationGroup,
  Order,
  Product,
  Settings,
  User,
} from '../types';

const STATUS_OPTIONS = [
  'ORDER_PLACED',
  'PAYMENT_CONFIRMED',
  'ORDER_ACCEPTED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'REJECTED',
];

const NAV_ITEMS = [
  { key: 'dashboard', path: '/admin/dashboard', label: 'Dashboard & Analytics', icon: LayoutDashboard },
  { key: 'orders', path: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { key: 'menu', path: '/admin/menu', label: 'Menu Management', icon: Coffee },
  { key: 'categories', path: '/admin/categories', label: 'Categories', icon: FolderTree },
  { key: 'customizations', path: '/admin/customizations', label: 'Customizations', icon: Sliders },
  { key: 'reservations', path: '/admin/reservations', label: 'Reservations', icon: CalendarDays },
  { key: 'tables', path: '/admin/tables', label: 'Tables', icon: Table2 },
  { key: 'customers', path: '/admin/customers', label: 'Customers', icon: Users },
  { key: 'payments', path: '/admin/payments', label: 'Payments', icon: CreditCard },
  { key: 'delivery', path: '/admin/delivery', label: 'Delivery', icon: Bike },
  { key: 'inventory', path: '/admin/inventory', label: 'Inventory', icon: Package },
  { key: 'coupons', path: '/admin/coupons', label: 'Coupons & Offers', icon: Tag },
  { key: 'reviews', path: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
  { key: 'staff', path: '/admin/staff', label: 'Staff & Roles', icon: UserCog },
  { key: 'notifications', path: '/admin/notifications', label: 'Notifications', icon: Bell },
  { key: 'content', path: '/admin/content', label: 'Website Content', icon: FileText },
  { key: 'settings', path: '/admin/settings', label: 'Settings', icon: SettingsIcon },
  { key: 'activity-logs', path: '/admin/activity-logs', label: 'Activity Logs', icon: History },
] as const;

type PaymentRow = {
  id: string;
  orderNumber: string;
  customerName: string;
  provider: string;
  razorpayPaymentId?: string;
  method?: string;
  amount: number;
  status: string;
  isDemo?: boolean;
  createdAt: string;
};

export const AdminPage: React.FC = () => {
  const { user, setSession, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  const segment = location.pathname.split('/')[2] || 'dashboard';
  const normalizedSegment =
    segment === 'bookings'
      ? 'reservations'
      : segment === 'offers'
        ? 'coupons'
        : segment === 'analytics'
          ? 'dashboard'
          : segment;
  const activeKey = NAV_ITEMS.some((n) => n.key === normalizedSegment)
    ? normalizedSegment
    : 'dashboard';

  const [loginEmail, setLoginEmail] = useState('admin@plazacafe.in');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  const [overview, setOverview] = useState<{
    stats: {
      totalOrders: number;
      todaysRevenue: number;
      totalRevenue: number;
      totalCustomers: number;
      pendingOrders: number;
      completedOrders: number;
      cancelledOrders?: number;
      avgOrderValue?: number;
      activeReservations?: number;
      lowStockCount?: number;
    };
    popularProducts: Array<{ name: string; count: number; revenue: number }>;
    paymentMethods: Array<{ name: string; value: number }>;
    orderingModeSplit?: Array<{ name: string; value: number }>;
    revenueTrend: Array<{ day: string; revenue: number; orders: number }>;
    lowStockItems?: InventoryItem[];
  } | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [groups, setGroups] = useState<CustomizationGroup[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [customers, setCustomers] = useState<
    Array<User & { isActive?: boolean; orderCount: number; totalSpent: number }>
  >([]);
  const [staff, setStaff] = useState<
    Array<{ id: string; fullName: string; phone: string; vehicleType: string; vehicleNo: string }>
  >([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [reservations, setReservations] = useState<
    Array<{
      id: string;
      bookingCode: string;
      tableName: string;
      tableNumber: string;
      customerName: string;
      customerPhone: string;
      date: string;
      timeSlot: string;
      guests: number;
      status: string;
    }>
  >([]);

  const [custSearch, setCustSearch] = useState('');
  const [newProd, setNewProd] = useState({
    name: '',
    price: '',
    categoryId: 'cat_coffee',
    description: '',
    imageUrl: '',
    isVeg: true,
    customizationEnabled: true,
    customizationGroupIds: [] as string[],
  });
  const [newCat, setNewCat] = useState({ name: '', description: '', imageUrl: '/images/cat-coffee.jpg' });
  const [newGroup, setNewGroup] = useState({
    name: '',
    description: '',
    isRequired: false,
    minSelect: 0,
    maxSelect: 1,
    optionsText: 'Regular:0, Large:60',
  });
  const [newCpn, setNewCpn] = useState({
    code: '',
    title: '',
    discountPercent: '20',
    maxDiscount: '200',
    minOrderValue: '399',
  });

  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [floorTables, setFloorTables] = useState<FloorTable[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [adminReviews, setAdminReviews] = useState<AdminReview[]>([]);
  const [staffUsers, setStaffUsers] = useState<Array<{ id: string; fullName: string; email: string; role: string }>>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [siteContent, setSiteContent] = useState<SiteContent | null>(null);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);

  const loadAll = async () => {
    setLoadingAdmin(true);
    setAdminError(null);
    const results = await Promise.allSettled([
      api<NonNullable<typeof overview>>('/api/admin/overview'),
      api<{ orders: Order[] }>('/api/admin/orders'),
      api<{ products: Product[]; categories: Category[] }>('/api/admin/products'),
      api<{ categories: Category[] }>('/api/admin/categories'),
      api<{ groups: CustomizationGroup[] }>('/api/admin/customizations'),
      api<{ payments: PaymentRow[] }>('/api/admin/payments'),
      api<{ coupons: Coupon[] }>('/api/admin/coupons'),
      api<{ customers: typeof customers }>('/api/admin/customers'),
      api<{ staff: typeof staff }>('/api/admin/delivery-staff'),
      api<{ settings: Settings }>('/api/admin/settings'),
      api<{ reservations: typeof reservations }>('/api/admin/reservations'),
      api<{ tables: FloorTable[] }>('/api/admin/tables'),
      api<{ inventory: InventoryItem[] }>('/api/admin/inventory'),
      api<{ reviews: AdminReview[] }>('/api/admin/reviews'),
      api<{ staff: typeof staffUsers }>('/api/admin/staff'),
      api<{ notifications: AdminNotification[] }>('/api/admin/notifications'),
      api<{ content: SiteContent }>('/api/admin/content'),
      api<{ logs: ActivityLog[] }>('/api/admin/activity-logs'),
    ]);

    const [ov, ord, menu, cats, grp, pay, cpn, cust, stf, set, resv, tbls, inv, revs, su, notifs, cnt, logs] = results;
    const failures: string[] = [];

    if (ov.status === 'fulfilled') setOverview(ov.value); else failures.push('overview');
    if (ord.status === 'fulfilled') setOrders(ord.value.orders || []); else failures.push('orders');
    if (menu.status === 'fulfilled') setProducts(menu.value.products || []); else failures.push('menu');
    if (cats.status === 'fulfilled') setCategories(cats.value.categories || []); else failures.push('categories');
    if (grp.status === 'fulfilled') setGroups(grp.value.groups || []); else failures.push('customizations');
    if (pay.status === 'fulfilled') setPayments(pay.value.payments || []); else failures.push('payments');
    if (cpn.status === 'fulfilled') setCoupons(cpn.value.coupons || []); else failures.push('coupons');
    if (cust.status === 'fulfilled') setCustomers(cust.value.customers || []); else failures.push('customers');
    if (stf.status === 'fulfilled') setStaff(stf.value.staff || []); else failures.push('delivery');
    if (set.status === 'fulfilled') setSettings(set.value.settings); else failures.push('settings');
    if (resv.status === 'fulfilled') setReservations(resv.value.reservations || []); else failures.push('reservations');
    if (tbls.status === 'fulfilled') setFloorTables(tbls.value.tables || []);
    if (inv.status === 'fulfilled') setInventory(inv.value.inventory || []);
    if (revs.status === 'fulfilled') setAdminReviews(revs.value.reviews || []);
    if (su.status === 'fulfilled') setStaffUsers(su.value.staff || []);
    if (notifs.status === 'fulfilled') setNotifications(notifs.value.notifications || []);
    if (cnt.status === 'fulfilled') setSiteContent(cnt.value.content);
    if (logs.status === 'fulfilled') setActivityLogs(logs.value.logs || []);

    if (failures.length > 0) {
      setAdminError(
        `Could not load: ${failures.join(', ')}. Make sure the latest server is running on port 5000.`,
      );
    }
    setLoadingAdmin(false);
  };

  useEffect(() => {
    if (user?.role !== 'ADMIN') return;
    loadAll();
    const token = localStorage.getItem('plaza_token') || '';
    if (!token) return;
    // Real-time SSE sync: instant refresh when orders, payments, or reservations arrive
    const unsub = subscribeAdminEvents(token, () => {
      loadAll();
    });
    return unsub;
  }, [user]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    try {
      const res = await api<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPass, expectedRole: 'ADMIN' }),
      });
      setSession(res.token, res.user);
      navigate('/admin/dashboard');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Admin login failed');
    }
  };

  if (!user || user.role !== 'ADMIN' || segment === 'login') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-coffee px-4">
        <form
          onSubmit={handleAdminLogin}
          className="w-full max-w-md rounded-3xl border border-caramel/30 bg-espresso p-8 shadow-2xl"
        >
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-espresso text-caramel ring-1 ring-caramel/40">
            <Shield className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-center font-serif text-4xl text-warmwhite">
            FOOD PLAZA Admin
          </h1>
          <p className="mt-1 text-center text-xs text-mutedgrey">
            Role-protected management application. Customer accounts cannot access this panel.
          </p>
          <div className="mt-6 space-y-4">
            <input
              required
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="admin@plazacafe.in"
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
              Sign In to Admin Panel
            </button>
          </div>
          <p className="mt-5 text-center text-[11px] text-mutedgrey">
            Demo: admin@plazacafe.in / Admin@Plaza2026
          </p>
          <div className="mt-4 text-center">
            <Link to="/" className="text-xs text-caramel hover:underline">
              ← Back to Customer Storefront
            </Link>
          </div>
        </form>
      </div>
    );
  }

  const updateOrderStatus = async (
    orderId: string,
    status?: string,
    assignedPersonnelId?: string,
  ) => {
    await api(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, assignedPersonnelId }),
    });
    loadAll();
  };

  const handleExportPayments = async () => {
    const token = localStorage.getItem('plaza_token');
    const res = await fetch('/api/admin/payments/export', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plaza-cafe-payments.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const addProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    await api('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify({
        ...newProd,
        price: Number(newProd.price),
      }),
    });
    setNewProd({
      name: '',
      price: '',
      categoryId: categories[0]?.id || 'cat_coffee',
      description: '',
      imageUrl: '',
      isVeg: true,
      customizationEnabled: true,
      customizationGroupIds: [],
    });
    loadAll();
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    await api('/api/admin/categories', { method: 'POST', body: JSON.stringify(newCat) });
    setNewCat({ name: '', description: '', imageUrl: '/images/cat-coffee.jpg' });
    loadAll();
  };

  const addGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const options = newGroup.optionsText
      .split(',')
      .map((pair) => pair.trim())
      .filter(Boolean)
      .map((pair, idx) => {
        const [name, p] = pair.split(':');
        return {
          name: (name || '').trim(),
          price: Number(p || 0),
          isDefault: idx === 0 && newGroup.isRequired,
          isAvailable: true,
        };
      });
    await api('/api/admin/customizations', {
      method: 'POST',
      body: JSON.stringify({
        name: newGroup.name,
        description: newGroup.description,
        isRequired: newGroup.isRequired,
        minSelect: Number(newGroup.minSelect),
        maxSelect: Number(newGroup.maxSelect),
        options,
      }),
    });
    setNewGroup({
      name: '',
      description: '',
      isRequired: false,
      minSelect: 0,
      maxSelect: 1,
      optionsText: 'Regular:0, Large:60',
    });
    loadAll();
  };

  const toggleAttachGroup = async (groupId: string, product: Product) => {
    const attached = (product.customizationGroupIds || []).includes(groupId);
    await api(`/api/admin/customizations/${groupId}/attach`, {
      method: 'POST',
      body: JSON.stringify({ productId: product.id, attached: !attached }),
    });
    loadAll();
  };

  const PIE_COLORS = ['#BD8755', '#F5EBDD', '#6d452c'];
  const filteredCustomers = customers.filter(
    (c) =>
      c.fullName.toLowerCase().includes(custSearch.toLowerCase()) ||
      c.email.toLowerCase().includes(custSearch.toLowerCase()),
  );

  return (
    <div className="flex min-h-screen bg-coffee text-cream">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-cream/10 bg-coffee lg:flex">
        <div className="border-b border-cream/10 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-caramel/40 bg-espresso text-caramel">
              <Coffee className="h-4 w-4" />
            </span>
            <div>
              <p className="font-serif text-xl tracking-[0.12em] text-warmwhite">FOOD PLAZA</p>
              <p className="text-[9px] uppercase tracking-[0.28em] text-caramel">Admin Panel</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const active = activeKey === item.key;
            return (
              <Link
                key={item.key}
                to={item.path}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-medium transition ${
                  active
                    ? 'bg-caramel text-coffee'
                    : 'text-cream/75 hover:bg-espresso/70 hover:text-warmwhite'
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-cream/10 p-4">
          <Link to="/" className="mb-2 block text-center text-[11px] text-mutedgrey hover:text-caramel">
            View Customer App ↗
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/admin/login');
            }}
            className="btn-outline w-full py-2 text-xs"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 overflow-x-hidden">
        {/* Topbar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-cream/10 bg-coffee/80 px-6 py-4 backdrop-blur">
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-caramel">
              Management Console
            </p>
            <h1 className="font-serif text-3xl capitalize text-warmwhite">{activeKey}</h1>
          </div>

          <div className="flex items-center gap-3 lg:hidden">
            <select
              value={activeKey}
              onChange={(e) => navigate(`/admin/${e.target.value}`)}
              className="rounded-lg border border-caramel/40 bg-coffee px-3 py-1.5 text-xs text-warmwhite"
            >
              {NAV_ITEMS.map((n) => (
                <option key={n.key} value={n.key}>
                  {n.label}
                </option>
              ))}
            </select>
          </div>
        </header>

        <main className="p-6">
          {adminError && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              <span>{adminError}</span>
              <button
                type="button"
                onClick={loadAll}
                className="rounded-full bg-caramel px-3 py-1 font-semibold text-coffee"
              >
                Retry
              </button>
            </div>
          )}

          {loadingAdmin && !overview && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-2xl bg-espresso/40" />
              ))}
            </div>
          )}

          {/* DASHBOARD & ANALYTICS */}
          {activeKey === 'dashboard' && overview && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Today's Revenue", value: formatINR(overview.stats.todaysRevenue) },
                  { label: 'Total Revenue', value: formatINR(overview.stats.totalRevenue) },
                  { label: 'Avg Order Value', value: formatINR(overview.stats.avgOrderValue || 0) },
                  { label: 'Total Orders', value: overview.stats.totalOrders },
                  { label: 'Pending Orders', value: overview.stats.pendingOrders },
                  { label: 'Completed Orders', value: overview.stats.completedOrders },
                  { label: 'Active Reservations', value: overview.stats.activeReservations || 0 },
                  { label: 'Low Stock Alerts', value: overview.stats.lowStockCount || 0 },
                ].map((s) => (
                  <div key={s.label} className="card-surface p-5">
                    <p className="text-xs text-mutedgrey">{s.label}</p>
                    <p className="mt-2 font-serif text-3xl text-warmwhite">{s.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 xl:grid-cols-12">
                <div className="card-surface p-6 xl:col-span-8">
                  <h3 className="font-serif text-2xl text-warmwhite">Revenue Trend</h3>
                  <div className="mt-4 h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.revenueTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2f1e15" />
                        <XAxis dataKey="day" stroke="#A49A8D" fontSize={12} />
                        <YAxis stroke="#A49A8D" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            background: '#160F0B',
                            border: '1px solid #BD8755',
                            borderRadius: 12,
                          }}
                        />
                        <Bar dataKey="revenue" fill="#BD8755" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card-surface p-6 xl:col-span-4">
                  <h3 className="font-serif text-2xl text-warmwhite">Payment Split</h3>
                  <div className="mt-4 h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={overview.paymentMethods}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={52}
                          outerRadius={80}
                        >
                          {overview.paymentMethods.map((_, i) => (
                            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  {overview.orderingModeSplit && (
                    <div className="mt-3 space-y-1.5 border-t border-cream/10 pt-3 text-xs">
                      <p className="font-semibold uppercase tracking-wider text-mutedgrey">Ordering Modes</p>
                      {overview.orderingModeSplit.map((m) => (
                        <div key={m.name} className="flex justify-between">
                          <span className="text-cream/80">{m.name}</span>
                          <span className="font-semibold text-caramel">{m.value}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Extra Live Business Widgets */}
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="card-surface p-5">
                  <h4 className="font-serif text-xl text-warmwhite">Popular Products</h4>
                  <div className="mt-3 space-y-2 text-xs">
                    {overview.popularProducts.map((p) => (
                      <div key={p.name} className="flex justify-between border-b border-cream/5 pb-2">
                        <span className="text-cream/85">{p.name}</span>
                        <span className="font-semibold text-caramel">{p.count} sold</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card-surface p-5">
                  <h4 className="font-serif text-xl text-warmwhite">Low Stock Watch</h4>
                  <div className="mt-3 space-y-2 text-xs">
                    {(overview.lowStockItems || []).length === 0 ? (
                      <p className="text-emerald-400">All ingredients healthy!</p>
                    ) : (
                      (overview.lowStockItems || []).map((i) => (
                        <div key={i.id} className="flex justify-between border-b border-cream/5 pb-2">
                          <span className="text-cream/85">{i.name}</span>
                          <span className="font-semibold text-rose-400">
                            {i.quantity} {i.unit}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="card-surface p-5">
                  <h4 className="font-serif text-xl text-warmwhite">Latest Activity</h4>
                  <div className="mt-3 space-y-2 text-xs">
                    {activityLogs.slice(0, 5).map((l) => (
                      <div key={l.id} className="border-b border-cream/5 pb-2">
                        <span className="font-mono text-caramel">{l.action}</span>{' '}
                        <span className="text-cream/80">— {l.target}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ORDERS */}
          {activeKey === 'orders' && (
            <div className="space-y-4">
              {orders.map((o) => (
                <div key={o.id} className="card-surface p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="max-w-2xl">
                      <p className="font-mono text-base font-semibold text-warmwhite">
                        {o.orderNumber}
                      </p>
                      <p className="text-xs text-mutedgrey">
                        {o.customerName} • {o.customerPhone} • {formatDateTime(o.createdAt)}
                      </p>
                      <div className="mt-3 space-y-1.5 text-sm text-cream/90">
                        {o.items.map((i) => (
                          <div key={i.id}>
                            <strong>
                              {i.productName} × {i.quantity}
                            </strong>{' '}
                            <span className="text-xs text-caramel">({formatINR(i.totalPrice)})</span>
                            {i.selectedCustomizations && i.selectedCustomizations.length > 0 && (
                              <p className="text-[11px] text-mutedgrey">
                                {i.selectedCustomizations
                                  .map((c) => `${c.groupName}: ${c.optionName}`)
                                  .join(' · ')}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                      <p className="mt-2 text-xs text-caramel">
                        Total: {formatINR(o.totalAmount)} • {o.paymentMethod} ({o.paymentStatus})
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={o.status}
                        onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                        className="rounded-lg border border-caramel/40 bg-coffee px-3 py-2 text-xs text-warmwhite"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {getStatusLabel(s)}
                          </option>
                        ))}
                      </select>

                      <select
                        value={o.assignedPersonnelId || ''}
                        onChange={(e) => updateOrderStatus(o.id, undefined, e.target.value)}
                        className="rounded-lg border border-cream/20 bg-coffee px-3 py-2 text-xs text-cream"
                      >
                        <option value="">Assign Driver</option>
                        {staff.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.fullName}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* BOOKINGS / RESERVATIONS */}
          {activeKey === 'reservations' && (
            <div className="space-y-4">
              {reservations.length === 0 ? (
                <div className="card-surface p-10 text-center text-sm text-mutedgrey">
                  No table reservations yet.
                </div>
              ) : (
                reservations.map((r) => (
                  <div
                    key={r.id}
                    className="card-surface flex flex-wrap items-center justify-between gap-4 p-5"
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-caramel">{r.bookingCode}</p>
                      <p className="font-serif text-2xl text-warmwhite">
                        {r.tableName} ({r.tableNumber})
                      </p>
                      <p className="text-xs text-mutedgrey">
                        {r.customerName} • {r.customerPhone} • {r.date} at {r.timeSlot} • {r.guests}{' '}
                        guests
                      </p>
                    </div>
                    <select
                      value={r.status}
                      onChange={async (e) => {
                        await api(`/api/admin/reservations/${r.id}/status`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: e.target.value }),
                        });
                        loadAll();
                      }}
                      className="rounded-lg border border-caramel/40 bg-coffee px-3 py-2 text-xs text-warmwhite"
                    >
                      <option value="CONFIRMED">Confirmed</option>
                      <option value="SEATED">Seated</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                  </div>
                ))
              )}
            </div>
          )}

          {/* CUSTOMERS */}
          {activeKey === 'customers' && (
            <div className="space-y-4">
              <div className="relative max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-caramel" />
                <input
                  value={custSearch}
                  onChange={(e) => setCustSearch(e.target.value)}
                  placeholder="Search customers..."
                  className="input-field pl-10"
                />
              </div>
              <div className="card-surface overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-cream/10 text-xs uppercase text-mutedgrey">
                    <tr>
                      <th className="p-4">Name</th>
                      <th className="p-4">Email</th>
                      <th className="p-4">Orders</th>
                      <th className="p-4">Spent</th>
                      <th className="p-4">Account</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCustomers.map((c) => (
                      <tr key={c.id} className="border-b border-cream/5">
                        <td className="p-4 text-warmwhite">{c.fullName}</td>
                        <td className="p-4 text-mutedgrey">{c.email}</td>
                        <td className="p-4">{c.orderCount}</td>
                        <td className="p-4 font-semibold text-caramel">
                          {formatINR(c.totalSpent)}
                        </td>
                        <td className="p-4">
                          <button
                            type="button"
                            onClick={async () => {
                              await api(`/api/admin/customers/${c.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ isActive: c.isActive === false }),
                              });
                              loadAll();
                            }}
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                              c.isActive !== false
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-rose-500/15 text-rose-300'
                            }`}
                          >
                            {c.isActive !== false ? 'Active' : 'Disabled'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* MENU ITEMS */}
          {activeKey === 'menu' && (
            <div className="grid gap-6 xl:grid-cols-12">
              <form onSubmit={addProduct} className="card-surface space-y-3 self-start p-6 xl:sticky xl:top-6 xl:col-span-4">
                <h3 className="flex items-center gap-2 font-serif text-2xl text-warmwhite">
                  <Plus className="h-5 w-5 text-caramel" /> Create Product
                </h3>
                <input
                  required
                  placeholder="Product Name"
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  className="input-field"
                />
                <input
                  required
                  type="number"
                  placeholder="Base Price (INR)"
                  value={newProd.price}
                  onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
                  className="input-field"
                />
                <select
                  value={newProd.categoryId}
                  onChange={(e) => setNewProd({ ...newProd, categoryId: e.target.value })}
                  className="input-field"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  placeholder="Image URL (optional)"
                  value={newProd.imageUrl}
                  onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })}
                  className="input-field"
                />
                <textarea
                  rows={2}
                  placeholder="Description"
                  value={newProd.description}
                  onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                  className="input-field"
                />
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={newProd.isVeg}
                    onChange={(e) => setNewProd({ ...newProd, isVeg: e.target.checked })}
                  />
                  Vegetarian
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={newProd.customizationEnabled}
                    onChange={(e) =>
                      setNewProd({ ...newProd, customizationEnabled: e.target.checked })
                    }
                  />
                  Enable Customization
                </label>
                <button type="submit" className="btn-primary w-full">
                  Add Product
                </button>
              </form>

              <div className="max-h-[75vh] space-y-3 overflow-y-auto pr-1 xl:col-span-8">
                {products.map((p) => (
                  <div
                    key={p.id}
                    className="card-surface flex flex-wrap items-center justify-between gap-4 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="h-14 w-14 rounded-xl object-cover"
                      />
                      <div>
                        <p className="font-serif text-xl text-warmwhite">{p.name}</p>
                        <p className="text-xs text-caramel">
                          {formatINR(p.price)} •{' '}
                          {p.customizationEnabled ? 'Customisable' : 'Fixed Item'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/api/admin/products/${p.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ isAvailable: !p.isAvailable }),
                          });
                          loadAll();
                        }}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                          p.isAvailable
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {p.isAvailable ? 'Available' : 'Sold Out'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/api/admin/products/${p.id}`, { method: 'DELETE' });
                          loadAll();
                        }}
                        className="text-mutedgrey hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CATEGORIES */}
          {activeKey === 'categories' && (
            <div className="grid gap-6 xl:grid-cols-12">
              <form onSubmit={addCategory} className="card-surface space-y-3 p-6 xl:col-span-4">
                <h3 className="font-serif text-2xl text-warmwhite">Add Category</h3>
                <input
                  required
                  placeholder="Category Name"
                  value={newCat.name}
                  onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                  className="input-field"
                />
                <input
                  placeholder="Description"
                  value={newCat.description}
                  onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
                  className="input-field"
                />
                <input
                  placeholder="Image URL"
                  value={newCat.imageUrl}
                  onChange={(e) => setNewCat({ ...newCat, imageUrl: e.target.value })}
                  className="input-field"
                />
                <button type="submit" className="btn-primary w-full">
                  Create Category
                </button>
              </form>
              <div className="grid gap-3 sm:grid-cols-2 xl:col-span-8">
                {categories.map((c) => (
                  <div key={c.id} className="card-surface flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <img src={c.imageUrl} alt={c.name} className="h-12 w-12 rounded-xl object-cover" />
                      <div>
                        <p className="font-serif text-xl text-warmwhite">{c.name}</p>
                        <p className="text-[11px] text-mutedgrey">{c.slug}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/api/admin/categories/${c.id}`, { method: 'DELETE' });
                        loadAll();
                      }}
                      className="text-mutedgrey hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CUSTOMIZATIONS */}
          {activeKey === 'customizations' && (
            <div className="grid gap-6 xl:grid-cols-12">
              <form onSubmit={addGroup} className="card-surface space-y-3 self-start p-6 xl:sticky xl:top-6 xl:col-span-4">
                <h3 className="font-serif text-2xl text-warmwhite">New Customization Group</h3>
                <input
                  required
                  placeholder="Group Name (e.g. Crust Style)"
                  value={newGroup.name}
                  onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
                  className="input-field"
                />
                <input
                  placeholder="Description"
                  value={newGroup.description}
                  onChange={(e) => setNewGroup({ ...newGroup, description: e.target.value })}
                  className="input-field"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    placeholder="Min Select"
                    value={newGroup.minSelect}
                    onChange={(e) => setNewGroup({ ...newGroup, minSelect: Number(e.target.value) })}
                    className="input-field"
                  />
                  <input
                    type="number"
                    placeholder="Max Select"
                    value={newGroup.maxSelect}
                    onChange={(e) => setNewGroup({ ...newGroup, maxSelect: Number(e.target.value) })}
                    className="input-field"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={newGroup.isRequired}
                    onChange={(e) => setNewGroup({ ...newGroup, isRequired: e.target.checked })}
                  />
                  Mandatory Selection
                </label>
                <div>
                  <label className="text-[11px] text-mutedgrey">
                    Options (format: <code>Name:Price, Name:Price</code>)
                  </label>
                  <input
                    required
                    value={newGroup.optionsText}
                    onChange={(e) => setNewGroup({ ...newGroup, optionsText: e.target.value })}
                    className="input-field mt-1"
                  />
                </div>
                <button type="submit" className="btn-primary w-full">
                  Create Group
                </button>
              </form>

              <div className="max-h-[75vh] space-y-4 overflow-y-auto pr-1 xl:col-span-8">
                {groups.map((g) => (
                  <div key={g.id} className="card-surface p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h4 className="font-serif text-2xl text-warmwhite">{g.name}</h4>
                        <p className="text-xs text-mutedgrey">
                          {g.isRequired ? 'Required' : 'Optional'} • Min {g.minSelect} / Max{' '}
                          {g.maxSelect}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/api/admin/customizations/${g.id}`, { method: 'DELETE' });
                          loadAll();
                        }}
                        className="text-mutedgrey hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {g.options.map((o) => (
                        <span
                          key={o.id}
                          className="rounded-full border border-cream/15 bg-coffee px-3 py-1 text-xs"
                        >
                          {o.name}{' '}
                          <span className="text-caramel">
                            {o.price > 0 ? `+${formatINR(o.price)}` : 'Free'}
                          </span>
                        </span>
                      ))}
                    </div>
                    <div className="mt-4 border-t border-cream/10 pt-3">
                      <p className="mb-2 text-[11px] uppercase tracking-wider text-mutedgrey">
                        Attach to Products:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {products.slice(0, 8).map((p) => {
                          const attached = (p.customizationGroupIds || []).includes(g.id);
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => toggleAttachGroup(g.id, p)}
                              className={`rounded-full px-2.5 py-1 text-[10px] font-medium transition ${
                                attached
                                  ? 'bg-caramel text-coffee'
                                  : 'border border-cream/15 text-mutedgrey hover:border-caramel'
                              }`}
                            >
                              {p.name.split(' ').slice(0, 2).join(' ')}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PAYMENTS */}
          {activeKey === 'payments' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button type="button" onClick={handleExportPayments} className="btn-primary py-2 text-xs">
                  <Download className="h-4 w-4" /> Export CSV Report
                </button>
              </div>
              <div className="card-surface overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-cream/10 text-xs uppercase text-mutedgrey">
                    <tr>
                      <th className="p-4">Transaction ID</th>
                      <th className="p-4">Order</th>
                      <th className="p-4">Customer</th>
                      <th className="p-4">Method</th>
                      <th className="p-4">Amount</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((pay) => (
                      <tr key={pay.id} className="border-b border-cream/5">
                        <td className="p-4 font-mono text-xs text-cream">
                          {pay.razorpayPaymentId || pay.id}
                        </td>
                        <td className="p-4 font-mono text-xs text-caramel">{pay.orderNumber}</td>
                        <td className="p-4 text-warmwhite">{pay.customerName}</td>
                        <td className="p-4 text-xs text-mutedgrey">
                          {pay.provider} {pay.method ? `(${pay.method})` : ''}
                        </td>
                        <td className="p-4 font-semibold text-warmwhite">
                          {formatINR(pay.amount)}
                        </td>
                        <td className="p-4">
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                            {pay.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* DELIVERY */}
          {activeKey === 'delivery' && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {staff.map((d) => (
                <div key={d.id} className="card-surface p-5">
                  <p className="font-serif text-2xl text-warmwhite">{d.fullName}</p>
                  <p className="text-xs text-mutedgrey">{d.phone}</p>
                  <p className="mt-2 text-xs text-caramel">
                    {d.vehicleType} • {d.vehicleNo}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* OFFERS */}
          {activeKey === 'coupons' && (
            <div className="grid gap-6 xl:grid-cols-12">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await api('/api/admin/coupons', {
                    method: 'POST',
                    body: JSON.stringify({
                      code: newCpn.code,
                      title: newCpn.title,
                      description: `${newCpn.discountPercent}% off up to ₹${newCpn.maxDiscount} on orders above ₹${newCpn.minOrderValue}.`,
                      discountPercent: Number(newCpn.discountPercent),
                      maxDiscount: Number(newCpn.maxDiscount),
                      minOrderValue: Number(newCpn.minOrderValue),
                    }),
                  });
                  setNewCpn({ code: '', title: '', discountPercent: '20', maxDiscount: '200', minOrderValue: '399' });
                  loadAll();
                }}
                className="card-surface space-y-3 p-6 xl:col-span-4"
              >
                <h3 className="font-serif text-2xl text-warmwhite">Create Coupon</h3>
                <input
                  required
                  placeholder="CODE"
                  value={newCpn.code}
                  onChange={(e) => setNewCpn({ ...newCpn, code: e.target.value.toUpperCase() })}
                  className="input-field"
                />
                <input
                  required
                  placeholder="Offer Title"
                  value={newCpn.title}
                  onChange={(e) => setNewCpn({ ...newCpn, title: e.target.value })}
                  className="input-field"
                />
                <button type="submit" className="btn-primary w-full">
                  Create Offer
                </button>
              </form>
              <div className="max-h-[75vh] space-y-3 overflow-y-auto pr-1 xl:col-span-8">
                {coupons.map((c) => (
                  <div key={c.id} className="card-surface flex items-center justify-between p-5">
                    <div>
                      <code className="text-sm font-bold text-caramel">{c.code}</code>
                      <p className="font-serif text-xl text-warmwhite">{c.title}</p>
                      <p className="text-xs text-mutedgrey">{c.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/api/admin/coupons/${c.id}`, { method: 'DELETE' });
                        loadAll();
                      }}
                      className="text-mutedgrey hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeKey === 'tables' && (
            <TablesFloorPlanModule tables={floorTables} onRefresh={loadAll} />
          )}
          {activeKey === 'inventory' && (
            <InventoryModule inventory={inventory} onRefresh={loadAll} />
          )}
          {activeKey === 'reviews' && (
            <ReviewsModule reviews={adminReviews} onRefresh={loadAll} />
          )}
          {activeKey === 'staff' && <StaffRolesModule staff={staffUsers} onRefresh={loadAll} />}
          {activeKey === 'notifications' && (
            <NotificationsModule notifications={notifications} />
          )}
          {activeKey === 'content' && (
            <ContentModule content={siteContent} onRefresh={loadAll} />
          )}
          {activeKey === 'activity-logs' && <ActivityLogsModule logs={activityLogs} />}

          {/* SETTINGS */}
          {activeKey === 'settings' && settings && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(settings) });
                loadAll();
              }}
              className="card-surface max-w-2xl space-y-4 p-6"
            >
              <h3 className="font-serif text-2xl text-warmwhite">Cafe Settings</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <input
                  value={settings.cafeName}
                  onChange={(e) => setSettings({ ...settings, cafeName: e.target.value })}
                  className="input-field"
                  placeholder="Cafe Name"
                />
                <input
                  value={settings.contactNumber}
                  onChange={(e) => setSettings({ ...settings, contactNumber: e.target.value })}
                  className="input-field"
                  placeholder="Contact Number"
                />
                <input
                  value={settings.openingHours}
                  onChange={(e) => setSettings({ ...settings, openingHours: e.target.value })}
                  className="input-field sm:col-span-2"
                  placeholder="Opening Hours"
                />
                <input
                  type="number"
                  value={settings.deliveryCharge}
                  onChange={(e) =>
                    setSettings({ ...settings, deliveryCharge: Number(e.target.value) })
                  }
                  className="input-field"
                  placeholder="Delivery Charge"
                />
                <input
                  type="number"
                  value={settings.taxPercent}
                  onChange={(e) =>
                    setSettings({ ...settings, taxPercent: Number(e.target.value) })
                  }
                  className="input-field"
                  placeholder="Tax %"
                />
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={settings.codEnabled}
                  onChange={(e) => setSettings({ ...settings, codEnabled: e.target.checked })}
                />
                Enable Cash on Delivery
              </label>
              <button type="submit" className="btn-primary">
                Save Settings
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
};
