import { Router } from 'express';
import { db, genId } from '../db.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { emitEvent } from '../utils/events.js';
import { isValidOrderTransition } from '../utils/validation.js';

const router = Router();
router.use(requireAuth, requireRole('DELIVERY', 'ADMIN'));

const getPersonnelForUser = (userId: string) =>
  db.get().deliveryPersonnel.find((p) => p.userId === userId) || null;

router.get('/orders', (req: AuthRequest, res) => {
  const store = db.get();
  const personnel = getPersonnelForUser(req.user!.userId);
  const orders =
    req.user?.role === 'ADMIN'
      ? store.orders
      : store.orders.filter(
          (o) =>
            o.assignedPersonnelId === personnel?.id ||
            (o.orderType === 'DELIVERY' && !o.assignedPersonnelId && (o.status as string) === 'READY_FOR_PICKUP'),
        );
  res.json({ orders, personnel });
});

router.patch('/orders/:id/status', (req: AuthRequest, res) => {
  const { status, note } = req.body || {};
  const allowed = ['OUT_FOR_DELIVERY', 'DELIVERED'];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: 'Delivery personnel can set OUT_FOR_DELIVERY or DELIVERED' });
    return;
  }
  const store = db.get();
  const personnel = getPersonnelForUser(req.user!.userId);
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  if (req.user?.role !== 'ADMIN' && order.assignedPersonnelId !== personnel?.id) {
    res.status(403).json({ error: 'Not authorized for this order' });
    return;
  }
  if (!isValidOrderTransition(order.status, String(status))) {
    res.status(409).json({ error: `Invalid transition from ${order.status} to ${status}` });
    return;
  }
  const now = new Date().toISOString();
  order.status = status;
  order.updatedAt = now;
  order.statusHistory.push({
    status,
    at: now,
    note: note || (status === 'DELIVERED' ? 'Delivered to customer' : 'Out for delivery'),
  });
  db.save();
  emitEvent('admin', 'order:updated', { orderId: order.id, status });
  emitEvent(`order:${order.id}`, 'order:updated', { orderId: order.id, status });
  res.json({ order });
});

router.post('/location', (req: AuthRequest, res) => {
  const { orderId, lat, lng, heading } = req.body || {};
  const personnel = getPersonnelForUser(req.user!.userId);
  if (!personnel) {
    res.status(404).json({ error: 'Delivery profile not found' });
    return;
  }
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (Number.isNaN(numLat) || Number.isNaN(numLng)) {
    res.status(400).json({ error: 'Valid latitude and longitude required' });
    return;
  }
  const loc = {
    id: genId('loc'),
    personnelId: personnel.id,
    orderId: orderId || null,
    lat: numLat,
    lng: numLng,
    heading: heading !== undefined ? Number(heading) : undefined,
    recordedAt: new Date().toISOString(),
  };
  db.get().deliveryLocations.push(loc);
  db.save();
  res.status(201).json({ location: loc });
});

export default router;
