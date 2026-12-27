import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { db, genId, logActivity, withDbLock } from '../db.js';
import { requireAuth, requireRole, type AuthPayload, type AuthRequest } from '../middleware/auth.js';
import { emitEvent, subscribeSse } from '../utils/events.js';
import { isValidOrderTransition, pickAllowed, sanitizeCsvCell } from '../utils/validation.js';

const router = Router();

// SSE stream for authenticated admins (accepts Authorization header or ?token= for EventSource)
router.get('/events', (req, res) => {
  const header = req.headers.authorization;
  const queryToken = typeof req.query.token === 'string' ? req.query.token : '';
  const token = header?.startsWith('Bearer ') ? header.slice(7) : queryToken;
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as AuthPayload;
    if (decoded.role !== 'ADMIN') {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    subscribeSse(res, 'admin');
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token' });
  }
});

router.use(requireAuth, requireRole('ADMIN'));

router.get('/overview', (_req, res) => {
  const store = db.get();
  const todayStr = new Date().toISOString().slice(0, 10);
  const orders = store.orders;
  const paidOrders = orders.filter(
    (o) => o.paymentStatus === 'PAID' || o.status === 'DELIVERED',
  );
  const todaysRevenue = paidOrders
    .filter((o) => o.createdAt.slice(0, 10) === todayStr)
    .reduce((s, o) => s + o.totalAmount, 0);
  const totalRevenue = paidOrders.reduce((s, o) => s + o.totalAmount, 0);
  const pendingOrders = orders.filter(
    (o) => !['DELIVERED', 'CANCELLED', 'REJECTED'].includes(o.status),
  ).length;
  const completedOrders = orders.filter((o) => o.status === 'DELIVERED').length;
  const cancelledOrders = orders.filter((o) => {
    const st = o.status as string;
    return st === 'CANCELLED' || st === 'REJECTED';
  }).length;
  const avgOrderValue = paidOrders.length > 0 ? Math.round(totalRevenue / paidOrders.length) : 0;
  const activeReservations = store.reservations.filter(
    (r) => r.status === 'CONFIRMED' || r.status === 'SEATED',
  ).length;
  const lowStockCount = store.inventory.filter((i) => i.quantity <= i.lowStockThreshold).length;

  const orderingModeSplit = [
    { name: 'Dine In', value: activeReservations },
    { name: 'Takeaway', value: orders.filter((o) => (o.orderType as string) === 'PICKUP').length },
    { name: 'Home Delivery', value: orders.filter((o) => (o.orderType as string) === 'DELIVERY').length },
  ];

  const productCountMap = new Map<string, { name: string; count: number; revenue: number }>();
  for (const o of orders) {
    for (const i of o.items) {
      const prev = productCountMap.get(i.productId) || { name: i.productName, count: 0, revenue: 0 };
      prev.count += i.quantity;
      prev.revenue += i.totalPrice;
      productCountMap.set(i.productId, prev);
    }
  }
  const popularProducts = [...productCountMap.values()].sort((a, b) => b.count - a.count).slice(0, 5);

  const methodBreakdownMap = new Map<string, number>();
  for (const o of orders) {
    const key = o.paymentMethod.includes('RAZORPAY') ? 'Online (Razorpay)' : 'Cash on Delivery';
    methodBreakdownMap.set(key, (methodBreakdownMap.get(key) || 0) + 1);
  }
  const paymentMethods = [...methodBreakdownMap.entries()].map(([name, value]) => ({ name, value }));

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const revenueTrend: Array<{ day: string; date: string; revenue: number; orders: number }> = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - offset);
    const iso = d.toISOString().slice(0, 10);
    const dayOrders = orders.filter((o) => o.createdAt.slice(0, 10) === iso);
    const dayPaidRev = dayOrders
      .filter((o) => o.paymentStatus === 'PAID' || o.status === 'DELIVERED')
      .reduce((s, o) => s + o.totalAmount, 0);
    revenueTrend.push({
      day: dayLabels[d.getDay()],
      date: iso,
      revenue: Math.round(dayPaidRev),
      orders: dayOrders.length,
    });
  }

  res.json({
    stats: {
      totalOrders: orders.length,
      todaysRevenue,
      totalRevenue,
      totalCustomers: store.users.filter((u) => u.role === 'CUSTOMER').length,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      avgOrderValue,
      activeReservations,
      lowStockCount,
    },
    popularProducts,
    paymentMethods,
    orderingModeSplit,
    revenueTrend,
    recentOrders: orders.slice(0, 5),
    upcomingReservations: store.reservations.slice(0, 5),
    recentReviews: store.reviews.slice(0, 4),
    recentActivity: store.activityLogs.slice(0, 6),
    lowStockItems: store.inventory.filter((i) => i.quantity <= i.lowStockThreshold),
  });
});

// Orders
router.get('/orders', (_req, res) => {
  res.json({ orders: db.get().orders });
});

router.patch('/orders/:id/status', (req: AuthRequest, res) => {
  const { status, note, assignedPersonnelId } = req.body || {};
  const store = db.get();
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  const now = new Date().toISOString();
  if (status) {
    if (!isValidOrderTransition(order.status, String(status))) {
      res.status(409).json({
        error: `Cannot move order from ${order.status.replace(/_/g, ' ')} to ${String(status).replace(/_/g, ' ')}.`,
      });
      return;
    }
    order.status = status;
    order.statusHistory.push({
      status,
      at: now,
      note: note || `Status updated to ${String(status).replace(/_/g, ' ')}`,
    });
    if (status === 'CANCELLED' && order.paymentStatus === 'PAID') {
      order.paymentStatus = 'REFUNDED' as never;
    }
  }
  if (assignedPersonnelId !== undefined) {
    order.assignedPersonnelId = assignedPersonnelId || null;
  }
  order.updatedAt = now;
  logActivity(
    req.user?.email || 'admin',
    'UPDATE_ORDER_STATUS',
    order.orderNumber,
    `Status: ${order.status}`,
  );
  db.save();
  emitEvent('admin', 'order:updated', { orderId: order.id, status: order.status, paymentStatus: order.paymentStatus });
  emitEvent(`order:${order.id}`, 'order:updated', { orderId: order.id, status: order.status, paymentStatus: order.paymentStatus });
  res.json({ order });
});

// Menu Management
router.get('/products', (_req, res) => {
  res.json({
    products: db.get().products.filter((p) => !(p as { archivedAt?: string | null }).archivedAt),
    categories: db.get().categories.filter((c) => !(c as { archivedAt?: string | null }).archivedAt),
  });
});

router.post('/products', (req: AuthRequest, res) => {
  const store = db.get();
  const b = req.body || {};
  const cat = store.categories.find((c) => c.id === b.categoryId) || store.categories[0];
  const numericPrice = Number(b.price);
  if (!b.name || !String(b.name).trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
    res.status(400).json({ error: 'Valid product name and positive price are required' });
    return;
  }
  const now = new Date().toISOString();
  const baseSlug = String(b.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const slug = store.products.some((p) => p.slug === baseSlug)
    ? `${baseSlug}-${Date.now().toString(36).slice(-4)}`
    : baseSlug;
  const product = {
    id: genId('prod'),
    categoryId: cat.id,
    categorySlug: cat.slug,
    name: String(b.name).trim(),
    slug,
    description: String(b.description || 'Crafted fresh at Food Plaza.').trim(),
    price: Math.round(numericPrice),
    imageUrl: String(b.imageUrl || cat.imageUrl),
    isVeg: b.isVeg !== false,
    isAvailable: b.isAvailable !== false,
    isBestSeller: Boolean(b.isBestSeller),
    isNewArrival: Boolean(b.isNewArrival),
    isSignature: Boolean(b.isSignature),
    isFeatured: Boolean(b.isFeatured),
    customizationEnabled: Boolean(b.customizationEnabled),
    customizationGroupIds: Array.isArray(b.customizationGroupIds) ? b.customizationGroupIds : [],
    ingredients: Array.isArray(b.ingredients) ? b.ingredients : ['Fresh House Ingredients'],
    rating: 4.8,
    reviewCount: 0,
    prepTimeMins: Math.max(1, Number(b.prepTimeMins || 12)),
    variants: Array.isArray(b.variants) && b.variants.length > 0
      ? b.variants
      : [{ id: genId('v'), name: 'Regular', priceDelta: 0, isDefault: true }],
    addons: Array.isArray(b.addons) ? b.addons : [],
    createdAt: now,
    updatedAt: now,
  };
  store.products.unshift(product);
  logActivity(req.user?.email || 'admin', 'CREATE_PRODUCT', product.name, `₹${product.price}`);
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'products', action: 'create', id: product.id });
  res.status(201).json({ product });
});

router.patch('/products/:id', (req: AuthRequest, res) => {
  const store = db.get();
  const product = store.products.find((p) => p.id === req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  const b = req.body || {};
  if (b.categoryId) {
    const cat = store.categories.find((c) => c.id === b.categoryId);
    if (cat) {
      product.categoryId = cat.id;
      product.categorySlug = cat.slug;
    }
  }
  if (b.name !== undefined) product.name = String(b.name).trim();
  if (b.description !== undefined) product.description = String(b.description).trim();
  if (b.price !== undefined) {
    const numericPrice = Number(b.price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      res.status(400).json({ error: 'Price must be a positive number' });
      return;
    }
    product.price = Math.round(numericPrice);
  }
  if (b.imageUrl !== undefined) product.imageUrl = String(b.imageUrl);
  if (b.isVeg !== undefined) product.isVeg = Boolean(b.isVeg);
  if (b.isAvailable !== undefined) product.isAvailable = Boolean(b.isAvailable);
  if (b.isBestSeller !== undefined) product.isBestSeller = Boolean(b.isBestSeller);
  if (b.isNewArrival !== undefined) product.isNewArrival = Boolean(b.isNewArrival);
  if (b.isFeatured !== undefined) (product as { isFeatured?: boolean }).isFeatured = Boolean(b.isFeatured);
  if (b.customizationEnabled !== undefined) {
    (product as { customizationEnabled?: boolean }).customizationEnabled = Boolean(b.customizationEnabled);
  }
  if (Array.isArray(b.customizationGroupIds)) {
    (product as { customizationGroupIds?: string[] }).customizationGroupIds = b.customizationGroupIds;
  }
  product.updatedAt = new Date().toISOString();
  logActivity(req.user?.email || 'admin', 'UPDATE_PRODUCT', product.name, `₹${product.price}`);
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'products', action: 'update', id: product.id });
  res.json({ product });
});

router.delete('/products/:id', (req: AuthRequest, res) => {
  const store = db.get();
  const product = store.products.find((p) => p.id === req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  // Soft-archive if historical orders reference this product so order history stays intact
  const referencedInOrders = store.orders.some((o) => o.items.some((i) => i.productId === product.id));
  if (referencedInOrders) {
    product.isAvailable = false;
    (product as { archivedAt?: string | null }).archivedAt = new Date().toISOString();
    logActivity(req.user?.email || 'admin', 'ARCHIVE_PRODUCT', product.name, 'Referenced by past orders');
  } else {
    store.products = store.products.filter((p) => p.id !== req.params.id);
    logActivity(req.user?.email || 'admin', 'DELETE_PRODUCT', product.name);
  }
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'products', action: 'delete', id: req.params.id });
  res.json({ ok: true, archived: referencedInOrders });
});

// Coupons / Offers Management
router.get('/coupons', (_req, res) => {
  res.json({ coupons: db.get().coupons });
});

router.post('/coupons', (req, res) => {
  const b = req.body || {};
  if (!b.code || !b.discountPercent) {
    res.status(400).json({ error: 'Coupon code and discount percentage are required' });
    return;
  }
  const store = db.get();
  const coupon = {
    id: genId('cpn'),
    code: String(b.code).trim().toUpperCase(),
    title: String(b.title || `${b.discountPercent}% Off Offer`).trim(),
    description: String(b.description || '').trim(),
    discountPercent: Number(b.discountPercent),
    maxDiscount: Number(b.maxDiscount || 200),
    minOrderValue: Number(b.minOrderValue || 0),
    expiresAt: b.expiresAt || null,
    isActive: b.isActive !== false,
    usageCount: 0,
  };
  store.coupons.unshift(coupon);
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'coupons', action: 'create', id: coupon.id });
  res.status(201).json({ coupon });
});

router.patch('/coupons/:id', (req, res) => {
  const store = db.get();
  const coupon = store.coupons.find((c) => c.id === req.params.id);
  if (!coupon) {
    res.status(404).json({ error: 'Coupon not found' });
    return;
  }
  const allowed = pickAllowed(req.body, [
    'code', 'title', 'description', 'discountPercent', 'maxDiscount', 'minOrderValue', 'expiresAt', 'isActive',
  ]);
  Object.assign(coupon, allowed);
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'coupons', action: 'update', id: coupon.id });
  res.json({ coupon });
});

router.delete('/coupons/:id', (req, res) => {
  const store = db.get();
  store.coupons = store.coupons.filter((c) => c.id !== req.params.id);
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'coupons', action: 'delete', id: req.params.id });
  res.json({ ok: true });
});

// Customers & Delivery Staff (newest first)
router.get('/customers', (_req, res) => {
  const store = db.get();
  const customers = store.users
    .filter((u) => u.role === 'CUSTOMER')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map(({ passwordHash: _pw, ...u }) => ({
      ...u,
      orderCount: store.orders.filter((o) => o.userId === u.id).length,
      totalSpent: store.orders
        .filter((o) => o.userId === u.id)
        .reduce((s, o) => s + o.totalAmount, 0),
    }));
  res.json({ customers });
});

router.get('/delivery-staff', (_req, res) => {
  res.json({ staff: db.get().deliveryPersonnel });
});

// Categories Management
router.get('/categories', (_req, res) => {
  res.json({ categories: db.get().categories });
});

router.post('/categories', (req, res) => {
  const b = req.body || {};
  if (!b.name) {
    res.status(400).json({ error: 'Category name is required' });
    return;
  }
  const store = db.get();
  const category = {
    id: genId('cat'),
    name: String(b.name).trim(),
    slug: String(b.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
    description: String(b.description || '').trim(),
    imageUrl: String(b.imageUrl || '/images/cat-coffee.jpg'),
    displayOrder: Number(b.displayOrder || store.categories.length + 1),
    isActive: b.isActive !== false,
  };
  store.categories.push(category);
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'categories', action: 'create', id: category.id });
  res.status(201).json({ category });
});

router.patch('/categories/:id', (req, res) => {
  const store = db.get();
  const category = store.categories.find((c) => c.id === req.params.id);
  if (!category) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }
  const allowed = pickAllowed(req.body, ['name', 'slug', 'description', 'imageUrl', 'displayOrder', 'isActive']);
  Object.assign(category, allowed);
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'categories', action: 'update', id: category.id });
  res.json({ category });
});

router.delete('/categories/:id', (req, res) => {
  const store = db.get();
  const cat = store.categories.find((c) => c.id === req.params.id);
  if (!cat) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }
  const hasProducts = store.products.some(
    (p) => p.categoryId === cat.id && !(p as { archivedAt?: string | null }).archivedAt,
  );
  if (hasProducts) {
    cat.isActive = false;
    (cat as { archivedAt?: string | null }).archivedAt = new Date().toISOString();
  } else {
    store.categories = store.categories.filter((c) => c.id !== req.params.id);
  }
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'categories', action: 'delete', id: req.params.id });
  res.json({ ok: true, archived: hasProducts });
});

// Customization Groups & Options Management
router.get('/customizations', (_req, res) => {
  res.json({ groups: db.get().customizationGroups });
});

router.post('/customizations', (req: AuthRequest, res) => {
  const b = req.body || {};
  if (!b.name) {
    res.status(400).json({ error: 'Group name is required' });
    return;
  }
  const store = db.get();
  const group = {
    id: genId('cg'),
    name: String(b.name).trim(),
    description: String(b.description || '').trim(),
    isRequired: Boolean(b.isRequired),
    minSelect: Number(b.minSelect ?? (b.isRequired ? 1 : 0)),
    maxSelect: Number(b.maxSelect ?? 1),
    isActive: b.isActive !== false,
    options: Array.isArray(b.options)
      ? b.options.map((o: { id?: string; name: string; price?: number; isDefault?: boolean; isAvailable?: boolean }) => ({
          id: o.id || genId('opt'),
          name: String(o.name).trim(),
          price: Number(o.price || 0),
          isDefault: Boolean(o.isDefault),
          isAvailable: o.isAvailable !== false,
        }))
      : [],
  };
  store.customizationGroups.unshift(group);
  logActivity(req.user?.email || 'admin', 'CREATE_CUSTOMIZATION', group.name);
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'customizations', action: 'create', id: group.id });
  res.status(201).json({ group });
});

router.patch('/customizations/:id', (req, res) => {
  const store = db.get();
  const group = store.customizationGroups.find((g) => g.id === req.params.id);
  if (!group) {
    res.status(404).json({ error: 'Customization group not found' });
    return;
  }
  const b = req.body || {};
  if (b.name !== undefined) group.name = String(b.name).trim();
  if (b.description !== undefined) group.description = String(b.description).trim();
  if (b.isRequired !== undefined) group.isRequired = Boolean(b.isRequired);
  if (b.minSelect !== undefined) group.minSelect = Number(b.minSelect);
  if (b.maxSelect !== undefined) group.maxSelect = Number(b.maxSelect);
  if (b.isActive !== undefined) group.isActive = Boolean(b.isActive);
  if (Array.isArray(b.options)) {
    group.options = b.options.map((o: { id?: string; name: string; price?: number; isDefault?: boolean; isAvailable?: boolean }) => ({
      id: o.id || genId('opt'),
      name: String(o.name).trim(),
      price: Number(o.price || 0),
      isDefault: Boolean(o.isDefault),
      isAvailable: o.isAvailable !== false,
    }));
  }
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'customizations', action: 'update', id: group.id });
  res.json({ group });
});

router.delete('/customizations/:id', (req, res) => {
  const store = db.get();
  const gid = req.params.id;
  store.customizationGroups = store.customizationGroups.filter((g) => g.id !== gid);
  store.products.forEach((p) => {
    const prod = p as { customizationGroupIds?: string[] };
    if (Array.isArray(prod.customizationGroupIds)) {
      prod.customizationGroupIds = prod.customizationGroupIds.filter((id) => id !== gid);
    }
  });
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'customizations', action: 'delete', id: gid });
  res.json({ ok: true });
});

router.post('/customizations/:id/attach', (req, res) => {
  const { productId, attached } = req.body || {};
  const store = db.get();
  const product = store.products.find((p) => p.id === productId) as
    | (typeof store.products[number] & { customizationEnabled?: boolean; customizationGroupIds?: string[] })
    | undefined;
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  const gid = String(req.params.id);
  const current = new Set(product.customizationGroupIds || []);
  if (attached) {
    current.add(gid);
    product.customizationEnabled = true;
  } else {
    current.delete(gid);
  }
  product.customizationGroupIds = [...current];
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'customizations', action: 'attach', id: product.id });
  res.json({ product });
});

// Payments & CSV Export
router.get('/payments', (_req, res) => {
  const store = db.get();
  const enriched = store.payments.map((pay) => {
    const order = store.orders.find((o) => o.id === pay.orderId);
    return {
      ...pay,
      orderNumber: order?.orderNumber || pay.orderId,
      customerName: order?.customerName || '—',
      orderStatus: order?.status || '—',
    };
  });
  res.json({ payments: enriched });
});

router.get('/payments/export', (_req, res) => {
  const store = db.get();
  const rows = [
    ['Payment ID', 'Order Number', 'Customer', 'Provider', 'Method', 'Amount (INR)', 'Status', 'Demo', 'Created At'],
    ...store.payments.map((pay) => {
      const order = store.orders.find((o) => o.id === pay.orderId);
      return [
        pay.razorpayPaymentId || pay.id,
        order?.orderNumber || pay.orderId,
        order?.customerName || '',
        pay.provider,
        pay.method || '',
        String(pay.amount),
        pay.status,
        pay.isDemo ? 'YES' : 'NO',
        pay.createdAt,
      ];
    }),
  ];
  const csv = rows.map((r) => r.map((v) => sanitizeCsvCell(v)).join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="food-plaza-payments.csv"');
  res.send(csv);
});

// Customer toggle active
router.patch('/customers/:id', (req, res) => {
  const store = db.get();
  const user = store.users.find((u) => u.id === req.params.id && u.role === 'CUSTOMER');
  if (!user) {
    res.status(404).json({ error: 'Customer not found' });
    return;
  }
  if (req.body?.isActive !== undefined) {
    user.isActive = Boolean(req.body.isActive);
  }
  db.save();
  const { passwordHash: _pw, ...safe } = user;
  res.json({ customer: safe });
});

// Reservations Management
router.get('/reservations', (_req, res) => {
  res.json({
    reservations: db.get().reservations,
    tables: db.get().tables,
  });
});

router.patch('/reservations/:id/status', (req, res) => {
  const { status } = req.body || {};
  const allowed = ['CONFIRMED', 'SEATED', 'COMPLETED', 'CANCELLED'];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: 'Invalid reservation status' });
    return;
  }
  const reservation = db.get().reservations.find((r) => r.id === req.params.id);
  if (!reservation) {
    res.status(404).json({ error: 'Reservation not found' });
    return;
  }
  reservation.status = status;
  reservation.updatedAt = new Date().toISOString();
  db.save();
  emitEvent('admin', 'reservation:updated', { reservationId: reservation.id, status });
  res.json({ reservation });
});

// Tables Management (Floor Plan CRUD)
router.get('/tables', (_req, res) => {
  const store = db.get();
  const activeRes = store.reservations.filter(
    (r) => r.status === 'CONFIRMED' || r.status === 'SEATED',
  );
  const tables = store.tables.map((t) => {
    const seated = activeRes.find((r) => r.tableId === t.id && r.status === 'SEATED');
    const reserved = activeRes.find((r) => r.tableId === t.id && r.status === 'CONFIRMED');
    return {
      ...t,
      floorStatus: !t.isActive
        ? 'UNAVAILABLE'
        : seated
          ? 'OCCUPIED'
          : reserved
            ? 'RESERVED'
            : 'AVAILABLE',
      activeBooking: seated || reserved || null,
    };
  });
  res.json({ tables });
});

router.post('/tables', (req: AuthRequest, res) => {
  const b = req.body || {};
  if (!b.tableNumber || !b.name) {
    res.status(400).json({ error: 'Table number and name required' });
    return;
  }
  const table = {
    id: genId('tbl'),
    tableNumber: String(b.tableNumber).trim().toUpperCase(),
    name: String(b.name).trim(),
    capacity: Math.max(1, Number(b.capacity || 4)),
    zone: String(b.zone || 'Main Hall'),
    isActive: b.isActive !== false,
  };
  db.get().tables.push(table);
  logActivity(req.user?.email || 'admin', 'CREATE_TABLE', table.tableNumber, table.name);
  res.status(201).json({ table });
});

router.patch('/tables/:id', (req: AuthRequest, res) => {
  const table = db.get().tables.find((t) => t.id === req.params.id);
  if (!table) {
    res.status(404).json({ error: 'Table not found' });
    return;
  }
  const allowed = pickAllowed(req.body, ['tableNumber', 'name', 'capacity', 'zone', 'isActive']);
  Object.assign(table, allowed);
  logActivity(req.user?.email || 'admin', 'UPDATE_TABLE', table.tableNumber);
  db.save();
  emitEvent('admin', 'reservation:updated', { tableId: table.id });
  res.json({ table });
});

router.delete('/tables/:id', (req: AuthRequest, res) => {
  const store = db.get();
  store.tables = store.tables.filter((t) => t.id !== req.params.id);
  logActivity(req.user?.email || 'admin', 'DELETE_TABLE', String(req.params.id));
  db.save();
  res.json({ ok: true });
});

// Inventory Management
router.get('/inventory', (_req, res) => {
  res.json({ inventory: db.get().inventory });
});

router.post('/inventory', (req: AuthRequest, res) => {
  const b = req.body || {};
  if (!b.name) {
    res.status(400).json({ error: 'Ingredient name required' });
    return;
  }
  const item = {
    id: genId('inv'),
    name: String(b.name).trim(),
    unit: String(b.unit || 'kg'),
    quantity: Math.max(0, Number(b.quantity || 0)),
    lowStockThreshold: Math.max(0, Number(b.lowStockThreshold || 5)),
    supplier: String(b.supplier || 'Local Supplier'),
    lastUpdated: new Date().toISOString(),
  };
  db.get().inventory.unshift(item);
  logActivity(req.user?.email || 'admin', 'CREATE_INVENTORY', item.name, `${item.quantity} ${item.unit}`);
  db.save();
  res.status(201).json({ item });
});

router.patch('/inventory/:id', async (req: AuthRequest, res) => {
  const result = await withDbLock(() => {
    const item = db.get().inventory.find((i) => i.id === req.params.id);
    if (!item) {
      return { status: 404, body: { error: 'Inventory item not found' } };
    }
    const b = req.body || {};
    if (b.delta !== undefined) {
      const next = Math.round((item.quantity + Number(b.delta)) * 100) / 100;
      if (next < 0) {
        return { status: 409, body: { error: `Insufficient stock for ${item.name} (available: ${item.quantity} ${item.unit})` } };
      }
      item.quantity = next;
    }
    if (b.quantity !== undefined) item.quantity = Math.max(0, Number(b.quantity));
    if (b.lowStockThreshold !== undefined) item.lowStockThreshold = Math.max(0, Number(b.lowStockThreshold));
    item.lastUpdated = new Date().toISOString();
    logActivity(req.user?.email || 'admin', 'ADJUST_STOCK', item.name, `Now ${item.quantity} ${item.unit}`);
    db.save();
    return { status: 200, body: { item } };
  });
  res.status(result.status).json(result.body);
});

// Reviews Management
router.get('/reviews', (_req, res) => {
  res.json({ reviews: db.get().reviews });
});

router.patch('/reviews/:id', (req: AuthRequest, res) => {
  const review = db.get().reviews.find((r) => r.id === req.params.id) as
    | (typeof db.get extends () => { reviews: Array<infer R> } ? R : never) & {
        adminReply?: string;
        flagged?: boolean;
      }
    | undefined;
  if (!review) {
    res.status(404).json({ error: 'Review not found' });
    return;
  }
  if (req.body?.adminReply !== undefined) review.adminReply = String(req.body.adminReply);
  if (req.body?.flagged !== undefined) review.flagged = Boolean(req.body.flagged);
  logActivity(req.user?.email || 'admin', 'UPDATE_REVIEW', review.authorName);
  res.json({ review });
});

// Staff & Roles Directory
router.get('/staff', (_req, res) => {
  const store = db.get();
  const staff = store.users
    .filter((u) => u.role !== 'CUSTOMER')
    .map(({ passwordHash: _pw, ...u }) => u);
  res.json({ staff });
});

router.post('/staff', async (req: AuthRequest, res) => {
  const { fullName, email, phone, password, role = 'ADMIN' } = req.body || {};
  if (!fullName || !email || !password || String(password).length < 6) {
    res.status(400).json({ error: 'Name, email, and password (6+ chars) are required' });
    return;
  }
  const store = db.get();
  const normalized = String(email).trim().toLowerCase();
  if (store.users.some((u) => u.email.toLowerCase() === normalized)) {
    res.status(409).json({ error: 'A user with this email already exists' });
    return;
  }
  const allowedRole = role === 'DELIVERY' ? 'DELIVERY' : 'ADMIN';
  const now = new Date().toISOString();
  const user = {
    id: genId('usr'),
    fullName: String(fullName).trim(),
    email: normalized,
    phone: phone ? String(phone).trim() : undefined,
    passwordHash: await bcrypt.hash(String(password), 10),
    role: allowedRole as 'ADMIN' | 'DELIVERY',
    isActive: true,
    favouriteIds: [],
    createdAt: now,
    updatedAt: now,
  };
  store.users.unshift(user);
  if (allowedRole === 'DELIVERY') {
    store.deliveryPersonnel.push({
      id: genId('dp'),
      userId: user.id,
      fullName: user.fullName,
      phone: user.phone || '+91 98200 00000',
      vehicleType: 'Electric Scooter',
      vehicleNo: 'MH-02-NEW',
      isAvailable: true,
    });
  }
  logActivity(req.user?.email || 'admin', 'ADD_STAFF', user.email, `Role: ${allowedRole}`);
  db.save();
  const { passwordHash: _pw, ...safe } = user;
  res.status(201).json({ staffMember: safe });
});

// Notifications Center (live computed alerts + stored notifications)
router.get('/notifications', (_req, res) => {
  const store = db.get();
  const generated = [
    ...store.orders
      .filter((o) => {
        const st = o.status as string;
        return st === 'ORDER_PLACED' || st === 'PAYMENT_CONFIRMED';
      })
      .map((o) => ({
        id: `n_ord_${o.id}`,
        title: `New Order ${o.orderNumber}`,
        message: `${o.customerName} placed an order worth ₹${o.totalAmount}`,
        type: 'ORDER',
        createdAt: o.createdAt,
        isRead: false,
      })),
    ...store.inventory
      .filter((i) => i.quantity <= i.lowStockThreshold)
      .map((i) => ({
        id: `n_inv_${i.id}`,
        title: `Low Stock: ${i.name}`,
        message: `Only ${i.quantity} ${i.unit} left (threshold: ${i.lowStockThreshold} ${i.unit})`,
        type: 'INVENTORY',
        createdAt: i.lastUpdated,
        isRead: false,
      })),
  ];
  res.json({ notifications: generated });
});

// Website Content Management
router.get('/content', (_req, res) => {
  res.json({ content: db.get().siteContent });
});

router.put('/content', (req: AuthRequest, res) => {
  const store = db.get();
  const allowed = pickAllowed(req.body, [
    'heroLabel', 'heroHeading', 'heroSubheading', 'promoBanner', 'aboutStory', 'instagramUrl', 'twitterUrl',
  ]);
  Object.assign(store.siteContent, allowed);
  logActivity(req.user?.email || 'admin', 'UPDATE_CONTENT', 'Website Content');
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'content' });
  res.json({ content: store.siteContent });
});

// Activity Audit Logs
router.get('/activity-logs', (_req, res) => {
  res.json({ logs: db.get().activityLogs });
});

// Settings
router.get('/settings', (_req, res) => {
  res.json({ settings: db.get().settings });
});

router.put('/settings', (req: AuthRequest, res) => {
  const store = db.get();
  const allowed = pickAllowed(req.body, [
    'cafeName', 'tagline', 'logoUrl', 'contactNumber', 'email', 'address', 'openingHours',
    'deliveryCharge', 'freeDeliveryAbove', 'minOrderAmount', 'taxPercent',
    'deliveryAvailable', 'pickupAvailable', 'codEnabled', 'razorpayEnabled',
  ]);
  Object.assign(store.settings, allowed);
  logActivity(req.user?.email || 'admin', 'UPDATE_SETTINGS', store.settings.cafeName);
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'settings' });
  res.json({ settings: store.settings });
});

export default router;
