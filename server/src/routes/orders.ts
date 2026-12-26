import { Router } from 'express';
import { z } from 'zod';
import { db, genId, nextOrderNumber } from '../db.js';
import { optionalAuth, requireAuth, type AuthRequest } from '../middleware/auth.js';
import { calculateOrderTotals } from '../utils/pricing.js';

const router = Router();

const createOrderSchema = z.object({
  orderType: z.enum(['DELIVERY', 'PICKUP']),
  paymentMethod: z.enum(['RAZORPAY', 'COD']),
  customerName: z.string().min(2),
  customerPhone: z.string().min(8),
  customerEmail: z.string().email(),
  deliveryAddress: z
    .object({
      houseNumber: z.string().min(1),
      street: z.string().min(1),
      landmark: z.string().optional(),
      city: z.string().optional(),
      pincode: z.string().min(4),
    })
    .optional()
    .nullable(),
  deliveryInstructions: z.string().max(300).optional(),
  couponCode: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string(),
        quantity: z.number().int().positive(),
        selectedVariant: z.string().optional().nullable(),
        selectedAddons: z.array(z.string()).optional(),
        selectedCustomizations: z
          .array(
            z.object({
              groupId: z.string(),
              optionId: z.string(),
            }),
          )
          .optional(),
        extraCheese: z.boolean().optional(),
        spiceLevel: z.string().optional().nullable(),
        specialInstructions: z.string().optional(),
      }),
    )
    .min(1),
});

router.post('/', optionalAuth, (req: AuthRequest, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid checkout data' });
    return;
  }
  const input = parsed.data;
  const store = db.get();
  const settings = store.settings;

  if (input.orderType === 'DELIVERY' && !settings.deliveryAvailable) {
    res.status(400).json({ error: 'Home delivery is currently paused. Please choose Pickup.' });
    return;
  }
  if (input.orderType === 'DELIVERY' && !input.deliveryAddress) {
    res.status(400).json({ error: 'Delivery address is required for home delivery' });
    return;
  }
  if (input.paymentMethod === 'COD' && !settings.codEnabled) {
    res.status(400).json({ error: 'Cash on Delivery is currently disabled by the cafe.' });
    return;
  }

  let totals;
  try {
    totals = calculateOrderTotals(input.items, input.orderType, input.couponCode);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to process order items' });
    return;
  }

  if (totals.subtotal < settings.minOrderAmount) {
    res.status(400).json({
      error: `Minimum order amount is ₹${settings.minOrderAmount}`,
    });
    return;
  }

  const now = new Date().toISOString();
  const orderId = genId('ord');
  const orderNumber = nextOrderNumber();
  const isCOD = input.paymentMethod === 'COD';

  const order = {
    id: orderId,
    orderNumber,
    userId: req.user?.userId || null,
    orderType: input.orderType,
    status: isCOD ? ('ORDER_PLACED' as const) : ('ORDER_PLACED' as const),
    paymentStatus: isCOD ? ('COD_PENDING' as const) : ('PENDING' as const),
    paymentMethod: input.paymentMethod,
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    customerEmail: input.customerEmail.trim().toLowerCase(),
    deliveryAddress: input.orderType === 'DELIVERY' ? input.deliveryAddress : null,
    deliveryInstructions: (input.deliveryInstructions || '').trim(),
    couponCode: totals.appliedCoupon,
    subtotal: totals.subtotal,
    discount: totals.discount,
    tax: totals.tax,
    deliveryCharge: totals.deliveryCharge,
    totalAmount: totals.totalAmount,
    estimatedDeliveryAt: new Date(Date.now() + (input.orderType === 'PICKUP' ? 20 : 35) * 60000).toISOString(),
    assignedPersonnelId: null as string | null,
    items: totals.detailedItems.map((i) => ({
      id: genId('oi'),
      productId: i.product.id,
      productName: i.product.name,
      productImage: i.product.imageUrl,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      totalPrice: i.totalPrice,
      selectedVariant: i.selectedVariant,
      selectedAddons: i.selectedAddons,
      selectedCustomizations: i.selectedCustomizations,
      extraCheese: i.extraCheese,
      spiceLevel: i.spiceLevel,
      specialInstructions: i.specialInstructions,
    })),
    statusHistory: [
      {
        status: 'ORDER_PLACED',
        at: now,
        note: isCOD
          ? 'Order placed with Cash on Delivery'
          : 'Order created — awaiting online payment verification',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  store.orders.unshift(order as never);

  if (totals.appliedCoupon) {
    const cpn = store.coupons.find((c) => c.code === totals.appliedCoupon);
    if (cpn) cpn.usageCount += 1;
  }

  // If COD, clear user's persisted cart right away
  if (isCOD) {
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

  db.save();
  res.status(201).json({ order });
});

router.get('/my', requireAuth, (req: AuthRequest, res) => {
  const orders = db
    .get()
    .orders.filter((o) => o.userId === req.user?.userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ orders });
});

router.get('/:idOrNumber/track', optionalAuth, (req: AuthRequest, res) => {
  const store = db.get();
  const key = req.params.idOrNumber;
  const order = store.orders.find((o) => o.id === key || o.orderNumber === key);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  const deliveryPerson = order.assignedPersonnelId
    ? store.deliveryPersonnel.find((d) => d.id === order.assignedPersonnelId) || null
    : null;
  const locations = deliveryPerson
    ? store.deliveryLocations
        .filter((l) => l.orderId === order.id && l.personnelId === deliveryPerson.id)
        .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())
    : [];

  res.json({
    order,
    deliveryPerson: deliveryPerson
      ? {
          fullName: deliveryPerson.fullName,
          phone: deliveryPerson.phone,
          vehicleType: deliveryPerson.vehicleType,
          vehicleNo: deliveryPerson.vehicleNo,
        }
      : null,
    liveLocation: locations[0] || null,
    googleMapsEnabled: Boolean(process.env.GOOGLE_MAPS_API_KEY),
  });
});

router.post('/:id/reorder', requireAuth, (req: AuthRequest, res) => {
  const store = db.get();
  const order = store.orders.find(
    (o) => o.id === req.params.id && o.userId === req.user?.userId,
  );
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  const ownerKey = `user:${req.user?.userId}`;
  let cart = store.carts.find((c) => c.ownerKey === ownerKey);
  if (!cart) {
    cart = {
      id: genId('cart'),
      ownerKey,
      couponCode: null,
      items: [],
      updatedAt: new Date().toISOString(),
    };
    store.carts.push(cart);
  }
  for (const item of order.items) {
    const product = store.products.find((p) => p.id === item.productId && p.isAvailable);
    if (!product) continue;
    cart.items.push({
      id: genId('ci'),
      productId: product.id,
      quantity: item.quantity,
      selectedVariant: item.selectedVariant,
      selectedAddons: item.selectedAddons || [],
      extraCheese: Boolean(item.extraCheese),
      spiceLevel: item.spiceLevel,
      specialInstructions: item.specialInstructions || '',
      unitPrice: item.unitPrice,
    });
  }
  cart.updatedAt = new Date().toISOString();
  db.save();
  res.json({ ok: true, count: cart.items.length });
});

export default router;
