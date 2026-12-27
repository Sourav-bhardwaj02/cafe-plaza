import { Router } from 'express';
import { z } from 'zod';
import { cartLineSignature, db, genId, nextOrderNumber, withDbLock } from '../db.js';
import { optionalAuth, requireAuth, type AuthRequest } from '../middleware/auth.js';
import { calculateOrderTotals, computeUnitPrice, validateAndPriceCustomizations } from '../utils/pricing.js';
import { emitEvent, subscribeSse } from '../utils/events.js';
import { maskAddress, maskPhone } from '../utils/validation.js';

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
  expectedTotal: z.number().nonnegative().optional().nullable(),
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

router.post('/', optionalAuth, async (req: AuthRequest, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid checkout data' });
    return;
  }
  const input = parsed.data;
  const idempotencyKey = String(req.headers['idempotency-key'] || '').trim().slice(0, 128);

  const outcome = await withDbLock(() => {
    const store = db.get();

    // Prevent duplicate order creation on retry/double-click
    if (idempotencyKey) {
      const existingEntry = store.idempotencyKeys.find((e) => e.key === idempotencyKey);
      if (existingEntry) {
        const existingOrder = store.orders.find((o) => o.id === existingEntry.orderId);
        if (existingOrder) {
          return { status: 200, body: { order: existingOrder, idempotent: true } };
        }
      }
    }

    const settings = store.settings;
    if (input.orderType === 'DELIVERY' && !settings.deliveryAvailable) {
      return { status: 400, body: { error: 'Home delivery is currently paused. Please choose Pickup.' } };
    }
    if (input.orderType === 'DELIVERY' && !input.deliveryAddress) {
      return { status: 400, body: { error: 'Delivery address is required for home delivery' } };
    }
    if (input.paymentMethod === 'COD' && !settings.codEnabled) {
      return { status: 400, body: { error: 'Cash on Delivery is currently disabled by the cafe.' } };
    }

    let totals;
    try {
      totals = calculateOrderTotals(input.items, input.orderType, input.couponCode);
    } catch (err) {
      return {
        status: 400,
        body: { error: err instanceof Error ? err.message : 'Unable to process order items' },
      };
    }

    if (totals.subtotal < settings.minOrderAmount) {
      return {
        status: 400,
        body: { error: `Minimum order amount is ₹${settings.minOrderAmount}` },
      };
    }

    // Revalidate against client's expected total so silent price edits never surprise the customer
    if (
      typeof input.expectedTotal === 'number' &&
      Math.abs(input.expectedTotal - totals.totalAmount) >= 1
    ) {
      return {
        status: 409,
        body: {
          code: 'PRICE_CHANGED',
          error: `Prices or charges updated (was ₹${input.expectedTotal}, now ₹${totals.totalAmount}). Please review your cart before placing the order.`,
          latestTotals: {
            subtotal: totals.subtotal,
            discount: totals.discount,
            tax: totals.tax,
            deliveryCharge: totals.deliveryCharge,
            totalAmount: totals.totalAmount,
            appliedCoupon: totals.appliedCoupon,
          },
        },
      };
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
      status: 'ORDER_PLACED' as const,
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

    if (idempotencyKey) {
      store.idempotencyKeys.unshift({ key: idempotencyKey, orderId, createdAt: now });
      if (store.idempotencyKeys.length > 250) {
        store.idempotencyKeys = store.idempotencyKeys.slice(0, 250);
      }
    }

    if (totals.appliedCoupon) {
      const cpn = store.coupons.find((c) => c.code === totals.appliedCoupon);
      if (cpn) cpn.usageCount += 1;
    }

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
    emitEvent('admin', 'order:created', { orderId, orderNumber, totalAmount: order.totalAmount });
    return { status: 201, body: { order } };
  });

  res.status(outcome.status).json(outcome.body);
});

router.get('/my', requireAuth, (req: AuthRequest, res) => {
  const orders = db
    .get()
    .orders.filter((o) => o.userId === req.user?.userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ orders });
});

// Real-time SSE stream for customer order status tracking
router.get('/:idOrNumber/events', (req, res) => {
  const key = req.params.idOrNumber;
  const order = db.get().orders.find((o) => o.id === key || o.orderNumber === key);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  subscribeSse(res, `order:${order.id}`);
});

router.get('/:idOrNumber/track', optionalAuth, (req: AuthRequest, res) => {
  const store = db.get();
  const key = req.params.idOrNumber;
  const order = store.orders.find((o) => o.id === key || o.orderNumber === key);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  const isPrivileged =
    Boolean(req.user) &&
    (req.user!.role === 'ADMIN' ||
      (order.userId && req.user!.userId === order.userId) ||
      req.user!.role === 'DELIVERY');

  const safeOrder = isPrivileged
    ? order
    : {
        ...order,
        customerPhone: maskPhone(order.customerPhone),
        customerEmail: order.customerEmail ? order.customerEmail.replace(/(^.).+(@.+)/, '$1•••$2') : '',
        deliveryAddress: maskAddress(order.deliveryAddress as { houseNumber?: string; street?: string; city?: string; pincode?: string } | null),
      };

  const deliveryPerson = order.assignedPersonnelId
    ? store.deliveryPersonnel.find((d) => d.id === order.assignedPersonnelId) || null
    : null;
  const locations = deliveryPerson
    ? store.deliveryLocations
        .filter((l) => l.orderId === order.id && l.personnelId === deliveryPerson.id)
        .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())
    : [];

  res.setHeader('Cache-Control', 'no-cache');
  res.json({
    order: safeOrder,
    deliveryPerson: deliveryPerson
      ? {
          fullName: deliveryPerson.fullName,
          phone: isPrivileged ? deliveryPerson.phone : maskPhone(deliveryPerson.phone),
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
  let addedCount = 0;
  let skippedCount = 0;
  for (const item of order.items) {
    const product = store.products.find(
      (p) => p.id === item.productId && !(p as { archivedAt?: string | null }).archivedAt && p.isAvailable,
    );
    if (!product) {
      skippedCount += 1;
      continue;
    }
    const rawCust = (item as { selectedCustomizations?: Array<{ groupId: string; optionId: string }> }).selectedCustomizations || [];
    let resolvedCust: Array<{ groupId: string; groupName: string; optionId: string; optionName: string; price: number }> = [];
    let extraPrice = 0;
    try {
      const custRes = validateAndPriceCustomizations(product, rawCust);
      resolvedCust = custRes.resolved;
      extraPrice = custRes.extraPrice;
    } catch {
      skippedCount += 1;
      continue;
    }
    const unitPrice = computeUnitPrice(
      product,
      resolvedCust.length > 0 ? null : item.selectedVariant,
      item.selectedAddons || [],
      Boolean(item.extraCheese),
      extraPrice,
    );
    const sig = cartLineSignature({
      productId: product.id,
      selectedVariant: resolvedCust.length > 0 ? null : item.selectedVariant,
      selectedAddons: item.selectedAddons || [],
      selectedCustomizations: resolvedCust,
      extraCheese: Boolean(item.extraCheese),
      spiceLevel: item.spiceLevel,
      specialInstructions: item.specialInstructions || '',
    });
    const match = cart.items.find(
      (ci) => cartLineSignature(ci as Parameters<typeof cartLineSignature>[0]) === sig,
    );
    if (match) {
      match.quantity = Math.min(50, match.quantity + item.quantity);
      match.unitPrice = unitPrice;
    } else {
      cart.items.push({
        id: genId('ci'),
        productId: product.id,
        quantity: item.quantity,
        selectedVariant: resolvedCust.length > 0 ? null : item.selectedVariant,
        selectedAddons: item.selectedAddons || [],
        selectedCustomizations: resolvedCust,
        extraCheese: Boolean(item.extraCheese),
        spiceLevel: item.spiceLevel,
        specialInstructions: item.specialInstructions || '',
        unitPrice,
      } as never);
    }
    addedCount += 1;
  }
  cart.updatedAt = new Date().toISOString();
  db.save();
  res.json({ ok: true, addedCount, skippedCount, count: cart.items.length });
});

export default router;
