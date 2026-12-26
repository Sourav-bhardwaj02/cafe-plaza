import { Router } from 'express';
import { db, genId } from '../db.js';
import { optionalAuth, type AuthRequest } from '../middleware/auth.js';
import { calculateOrderTotals, computeUnitPrice, validateAndPriceCustomizations } from '../utils/pricing.js';

const router = Router();

const getOwnerKey = (req: AuthRequest): string => {
  if (req.user) return `user:${req.user.userId}`;
  const sid = String(req.headers['x-cart-session'] || '').trim();
  return sid ? `sess:${sid}` : 'sess:anonymous';
};

const getOrCreateCart = (ownerKey: string) => {
  const store = db.get();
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
    db.save();
  }
  return cart;
};

const buildCartResponse = (cart: ReturnType<typeof getOrCreateCart>, orderType: 'DELIVERY' | 'PICKUP' = 'DELIVERY') => {
  const store = db.get();
  const enriched = cart.items
    .map((item) => {
      const product = store.products.find((p) => p.id === item.productId);
      if (!product) return null;
      return {
        ...item,
        productName: product.name,
        productSlug: product.slug,
        productImage: product.imageUrl,
        isVeg: product.isVeg,
        lineTotal: item.unitPrice * item.quantity,
      };
    })
    .filter(Boolean);

  if (enriched.length === 0) {
    return {
      cart: { id: cart.id, couponCode: null, items: [] },
      totals: { subtotal: 0, discount: 0, tax: 0, deliveryCharge: 0, totalAmount: 0, appliedCoupon: null, couponError: null },
    };
  }

  try {
    const totals = calculateOrderTotals(
      cart.items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        selectedVariant: i.selectedVariant,
        selectedAddons: i.selectedAddons,
        selectedCustomizations: (i as { selectedCustomizations?: Array<{ groupId: string; optionId: string }> }).selectedCustomizations,
        extraCheese: i.extraCheese,
        spiceLevel: i.spiceLevel,
        specialInstructions: i.specialInstructions,
      })),
      orderType,
      cart.couponCode,
    );
    return {
      cart: { id: cart.id, couponCode: totals.appliedCoupon, items: enriched },
      totals: {
        subtotal: totals.subtotal,
        discount: totals.discount,
        tax: totals.tax,
        deliveryCharge: totals.deliveryCharge,
        totalAmount: totals.totalAmount,
        appliedCoupon: totals.appliedCoupon,
        couponError: totals.couponError,
      },
    };
  } catch (err) {
    return {
      cart: { id: cart.id, couponCode: cart.couponCode, items: enriched },
      totals: {
        subtotal: enriched.reduce((s, i) => s + (i?.lineTotal || 0), 0),
        discount: 0,
        tax: 0,
        deliveryCharge: 0,
        totalAmount: enriched.reduce((s, i) => s + (i?.lineTotal || 0), 0),
        appliedCoupon: null,
        couponError: err instanceof Error ? err.message : 'Error calculating totals',
      },
    };
  }
};

router.get('/', optionalAuth, (req: AuthRequest, res) => {
  const orderType = req.query.orderType === 'PICKUP' ? 'PICKUP' : 'DELIVERY';
  const cart = getOrCreateCart(getOwnerKey(req));
  res.json(buildCartResponse(cart, orderType));
});

router.post('/items', optionalAuth, (req: AuthRequest, res) => {
  const {
    productId,
    quantity = 1,
    selectedVariant = null,
    selectedAddons = [],
    selectedCustomizations = [],
    extraCheese = false,
    spiceLevel = null,
    specialInstructions = '',
  } = req.body || {};

  const store = db.get();
  const product = store.products.find((p) => p.id === productId);
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  if (!product.isAvailable) {
    res.status(400).json({ error: `${product.name} is currently out of stock` });
    return;
  }

  let validatedCust;
  try {
    validatedCust = validateAndPriceCustomizations(
      product,
      Array.isArray(selectedCustomizations) ? selectedCustomizations : [],
    );
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid customization selection' });
    return;
  }

  const cart = getOrCreateCart(getOwnerKey(req));
  const variant = validatedCust.resolved.length > 0 ? null : selectedVariant || product.variants[0]?.name || null;
  const addonsKey = [...(selectedAddons || [])].sort().join('|');
  const custKey = validatedCust.resolved
    .map((c) => `${c.groupId}:${c.optionId}`)
    .sort()
    .join('|');
  const existing = cart.items.find((i) => {
    const ic = ((i as { selectedCustomizations?: Array<{ groupId: string; optionId: string }> }).selectedCustomizations || [])
      .map((c) => `${c.groupId}:${c.optionId}`)
      .sort()
      .join('|');
    return (
      i.productId === productId &&
      i.selectedVariant === variant &&
      [...i.selectedAddons].sort().join('|') === addonsKey &&
      ic === custKey &&
      i.extraCheese === Boolean(extraCheese) &&
      i.spiceLevel === (spiceLevel || null) &&
      i.specialInstructions === String(specialInstructions || '').trim()
    );
  });

  const unitPrice = computeUnitPrice(
    product,
    variant,
    selectedAddons,
    Boolean(extraCheese),
    validatedCust.extraPrice,
  );

  if (existing) {
    existing.quantity = Math.min(50, existing.quantity + Math.max(1, Number(quantity)));
    existing.unitPrice = unitPrice;
  } else {
    cart.items.push({
      id: genId('ci'),
      productId,
      quantity: Math.max(1, Math.min(50, Number(quantity))),
      selectedVariant: variant,
      selectedAddons: Array.isArray(selectedAddons) ? selectedAddons : [],
      selectedCustomizations: validatedCust.resolved,
      extraCheese: Boolean(extraCheese),
      spiceLevel: spiceLevel || null,
      specialInstructions: String(specialInstructions || '').trim().slice(0, 240),
      unitPrice,
    } as never);
  }
  cart.updatedAt = new Date().toISOString();
  db.save();
  res.json(buildCartResponse(cart));
});

router.patch('/items/:itemId', optionalAuth, (req: AuthRequest, res) => {
  const qty = Number(req.body?.quantity);
  const cart = getOrCreateCart(getOwnerKey(req));
  const idx = cart.items.findIndex((i) => i.id === req.params.itemId);
  if (idx === -1) {
    res.status(404).json({ error: 'Cart item not found' });
    return;
  }
  if (qty <= 0) {
    cart.items.splice(idx, 1);
  } else {
    cart.items[idx].quantity = Math.min(50, Math.floor(qty));
  }
  cart.updatedAt = new Date().toISOString();
  db.save();
  res.json(buildCartResponse(cart));
});

router.delete('/items/:itemId', optionalAuth, (req: AuthRequest, res) => {
  const cart = getOrCreateCart(getOwnerKey(req));
  cart.items = cart.items.filter((i) => i.id !== req.params.itemId);
  cart.updatedAt = new Date().toISOString();
  db.save();
  res.json(buildCartResponse(cart));
});

router.post('/coupon', optionalAuth, (req: AuthRequest, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const cart = getOrCreateCart(getOwnerKey(req));
  cart.couponCode = code || null;
  cart.updatedAt = new Date().toISOString();
  db.save();
  const result = buildCartResponse(cart);
  if (code && result.totals.couponError) {
    cart.couponCode = null;
    db.save();
    res.status(400).json({ error: result.totals.couponError, ...buildCartResponse(cart) });
    return;
  }
  res.json(result);
});

router.delete('/clear', optionalAuth, (req: AuthRequest, res) => {
  const cart = getOrCreateCart(getOwnerKey(req));
  cart.items = [];
  cart.couponCode = null;
  cart.updatedAt = new Date().toISOString();
  db.save();
  res.json(buildCartResponse(cart));
});

export default router;
