import { Router } from 'express';
import type express from 'express';
import { config } from '../config.js';
import { db, genId } from '../db.js';
import { optionalAuth, type AuthRequest } from '../middleware/auth.js';
import { emitEvent } from '../utils/events.js';
import {
  getRazorpayClient,
  verifyRazorpaySignature,
  verifyWebhookSignature,
} from '../utils/razorpay.js';

const router = Router();

router.get('/config', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.json({
    razorpayConfigured: config.hasRazorpay,
    razorpayKeyId: config.hasRazorpay ? config.razorpayKeyId : null,
    demoPaymentMode: !config.hasRazorpay && config.demoPaymentMode,
    codEnabled: db.get().settings.codEnabled,
    merchantName: db.get().settings.cafeName,
  });
});

// Check actual server-side payment status (used after interrupted payment / network timeout)
router.get('/order/:orderId/status', optionalAuth, (req: AuthRequest, res) => {
  const store = db.get();
  const order = store.orders.find(
    (o) => o.id === req.params.orderId || o.orderNumber === req.params.orderId,
  );
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  const latestPayment = store.payments
    .filter((p) => p.orderId === order.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

  res.setHeader('Cache-Control', 'no-cache');
  res.json({
    orderId: order.id,
    orderNumber: order.orderNumber,
    orderStatus: order.status,
    paymentStatus: order.paymentStatus,
    totalAmount: order.totalAmount,
    paid: order.paymentStatus === 'PAID',
    latestPaymentStatus: latestPayment?.status || null,
  });
});

// 1. Create Razorpay Order from the backend using Orders API
router.post('/razorpay/create', optionalAuth, async (req: AuthRequest, res) => {
  const { orderId } = req.body || {};
  const store = db.get();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  if (order.paymentStatus === 'PAID') {
    res.status(409).json({ error: 'Order is already paid' });
    return;
  }

  const amountPaise = Math.round(order.totalAmount * 100);
  const razorpay = getRazorpayClient();

  if (razorpay) {
    try {
      const rzpOrder = await razorpay.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt: order.orderNumber,
        notes: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          merchant: store.settings.cafeName,
        },
      });
      store.payments.push({
        id: genId('pay'),
        orderId: order.id,
        provider: 'RAZORPAY',
        razorpayOrderId: rzpOrder.id,
        razorpayPaymentId: '',
        razorpaySignature: '',
        amount: order.totalAmount,
        currency: 'INR',
        method: 'RAZORPAY',
        status: 'PENDING',
        isDemo: false,
        createdAt: new Date().toISOString(),
      } as never);
      db.save();

      res.json({
        mode: 'LIVE',
        keyId: config.razorpayKeyId,
        razorpayOrderId: rzpOrder.id,
        amount: amountPaise,
        currency: 'INR',
        orderNumber: order.orderNumber,
        merchantName: store.settings.cafeName,
      });
      return;
    } catch (err) {
      console.error('[Razorpay] Create order failed:', err);
      res.status(502).json({ error: 'Failed to initialize Razorpay order' });
      return;
    }
  }

  // Clearly marked sandbox/demo mode when credentials are unavailable
  if (!config.demoPaymentMode) {
    res.status(503).json({ error: 'Online payments are not configured yet' });
    return;
  }

  const demoOrderId = `order_demo_${Date.now()}`;
  store.payments.push({
    id: genId('pay'),
    orderId: order.id,
    provider: 'RAZORPAY',
    razorpayOrderId: demoOrderId,
    razorpayPaymentId: '',
    razorpaySignature: '',
    amount: order.totalAmount,
    currency: 'INR',
    method: 'UPI',
    status: 'PENDING',
    isDemo: true,
    createdAt: new Date().toISOString(),
  } as never);
  db.save();

  res.json({
    mode: 'DEMO',
    keyId: 'rzp_demo_sandbox',
    razorpayOrderId: demoOrderId,
    amount: amountPaise,
    currency: 'INR',
    orderNumber: order.orderNumber,
    merchantName: store.settings.cafeName,
  });
});

// 2. Verify live Razorpay signature on the backend
router.post('/razorpay/verify', optionalAuth, (req: AuthRequest, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  const store = db.get();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  if (order.paymentStatus === 'PAID') {
    res.json({ verified: true, order, duplicate: true });
    return;
  }

  if (!verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
    order.paymentStatus = 'FAILED' as never;
    db.save();
    res.status(400).json({ error: 'Invalid payment signature verification failed' });
    return;
  }

  const now = new Date().toISOString();
  order.paymentStatus = 'PAID' as never;
  order.status = 'PAYMENT_CONFIRMED' as never;
  order.updatedAt = now;
  order.statusHistory.push({
    status: 'PAYMENT_CONFIRMED',
    at: now,
    note: `Payment verified (${razorpay_payment_id})`,
  });

  const payment = store.payments.find((p) => p.razorpayOrderId === razorpay_order_id);
  if (payment) {
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    payment.status = 'PAID' as never;
  }

  clearOwnerCart(req);
  db.save();
  emitEvent('admin', 'order:updated', { orderId: order.id, status: order.status, paymentStatus: order.paymentStatus });
  emitEvent(`order:${order.id}`, 'order:updated', { orderId: order.id, status: order.status, paymentStatus: order.paymentStatus });
  res.json({ verified: true, order });
});

// 3. Clearly-labeled sandbox confirmation endpoint (disabled when DEMO_PAYMENT_MODE=false)
router.post('/demo-confirm', optionalAuth, (req: AuthRequest, res) => {
  if (config.hasRazorpay || !config.demoPaymentMode) {
    res.status(403).json({ error: 'Demo payments are disabled in production mode' });
    return;
  }
  const { orderId, razorpayOrderId, method = 'UPI', outcome = 'SUCCESS' } = req.body || {};
  const store = db.get();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  if (order.paymentStatus === 'PAID') {
    res.json({ verified: true, order, duplicate: true });
    return;
  }

  const now = new Date().toISOString();
  if (outcome !== 'SUCCESS') {
    order.paymentStatus = 'FAILED' as never;
    order.updatedAt = now;
    const payment = store.payments.find((p) => p.razorpayOrderId === razorpayOrderId);
    if (payment) payment.status = 'FAILED' as never;
    db.save();
    res.status(400).json({ error: 'Simulated sandbox payment failed / cancelled', order });
    return;
  }

  const demoPaymentId = `pay_demo_${Date.now()}`;
  order.paymentStatus = 'PAID' as never;
  order.status = 'PAYMENT_CONFIRMED' as never;
  order.paymentMethod = `RAZORPAY (${method})`;
  order.updatedAt = now;
  order.statusHistory.push({
    status: 'PAYMENT_CONFIRMED',
    at: now,
    note: `Sandbox demo payment confirmed via ${method} (${demoPaymentId})`,
  });

  const payment = store.payments.find((p) => p.razorpayOrderId === razorpayOrderId);
  if (payment) {
    payment.razorpayPaymentId = demoPaymentId;
    payment.razorpaySignature = 'demo_sandbox_verified';
    payment.method = method;
    payment.status = 'PAID' as never;
  }

  clearOwnerCart(req);
  db.save();
  emitEvent('admin', 'order:updated', { orderId: order.id, status: order.status, paymentStatus: order.paymentStatus });
  emitEvent(`order:${order.id}`, 'order:updated', { orderId: order.id, status: order.status, paymentStatus: order.paymentStatus });
  res.json({ verified: true, isDemo: true, order });
});

// 4. Razorpay Webhook handler (verifies HMAC against exact raw request body)
router.post('/razorpay/webhook', (req, res) => {
  const sig = String(req.headers['x-razorpay-signature'] || '');
  const rawBody = (req as express.Request & { rawBody?: string }).rawBody ?? JSON.stringify(req.body || {});

  if (config.isProduction && !config.razorpayWebhookSecret) {
    res.status(503).json({ error: 'Webhook verification secret not configured' });
    return;
  }
  if (config.razorpayWebhookSecret && !verifyWebhookSignature(rawBody, sig)) {
    res.status(400).json({ error: 'Invalid webhook signature' });
    return;
  }
  const event = req.body?.event;
  const paymentEntity = req.body?.payload?.payment?.entity;
  if (event === 'payment.captured' && paymentEntity?.order_id) {
    const store = db.get();
    const payment = store.payments.find((p) => p.razorpayOrderId === paymentEntity.order_id);
    if (payment && payment.status !== 'PAID') {
      payment.status = 'PAID' as never;
      payment.razorpayPaymentId = paymentEntity.id;
      const order = store.orders.find((o) => o.id === payment.orderId);
      if (order && order.paymentStatus !== 'PAID') {
        order.paymentStatus = 'PAID' as never;
        order.status = 'PAYMENT_CONFIRMED' as never;
        order.statusHistory.push({
          status: 'PAYMENT_CONFIRMED',
          at: new Date().toISOString(),
          note: `Webhook confirmed (${paymentEntity.id})`,
        });
        emitEvent('admin', 'order:updated', { orderId: order.id, status: order.status, paymentStatus: order.paymentStatus });
        emitEvent(`order:${order.id}`, 'order:updated', { orderId: order.id, status: order.status, paymentStatus: order.paymentStatus });
      }
      db.save();
    }
  }
  res.json({ received: true });
});

function clearOwnerCart(req: AuthRequest) {
  const store = db.get();
  const ownerKey = req.user
    ? `user:${req.user.userId}`
    : req.headers['x-cart-session']
      ? `sess:${req.headers['x-cart-session']}`
      : null;
  if (ownerKey) {
    const cart = store.carts.find((c) => c.ownerKey === ownerKey);
    if (cart) {
      cart.items = [];
      cart.couponCode = null;
    }
  }
}

export default router;
