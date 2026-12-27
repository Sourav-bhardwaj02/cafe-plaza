import { Router } from 'express';
import { db, genId, cartLineSignature, mergeGuestCartIntoUser } from '../db.js';
import { optionalAuth, requireAuth, type AuthRequest } from '../middleware/auth.js';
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
  let hasPriceChanges = false;
  let hasUnavailableItems = false;

  const enriched = cart.items
    .map((item) => {
      const product = store.products.find(
        (p) => p.id === item.productId && !(p as { archivedAt?: string | null }).archivedAt,
      );
      if (!product) {
        hasUnavailableItems = true;
        return null;
      }

      const rawCust = (item as { selectedCustomizations?: Array<{ groupId: string; optionId: string }> }).selectedCustomizations || [];
      let liveUnitPrice = item.unitPrice;
      let resolvedCust = rawCust;
      let itemError: string | null = null;
      try {
        const custRes = validateAndPriceCustomizations(product, rawCust);
        resolvedCust = custRes.resolved;
        liveUnitPrice = computeUnitPrice(
          product,
          custRes.resolved.length > 0 ? null : item.selectedVariant,
          item.selectedAddons || [],
          Boolean(item.extraCheese),
          custRes.extraPrice,
        );
      } catch (err) {
        itemError = err instanceof Error ? err.message : 'Customization no longer available';
        hasUnavailableItems = true;
      }

      const unavailable = !product.isAvailable || Boolean(itemError);
      if (unavailable) hasUnavailableItems = true;

      const priceChanged = liveUnitPrice !== item.unitPrice;
      if (priceChanged) hasPriceChanges = true;

      return {
        ...item,
        selectedCustomizations: resolvedCust,
        unitPrice: liveUnitPrice,
        previousUnitPrice: priceChanged ? item.unitPrice : null,
        priceChanged,
        unavailable,
        unavailableReason: !product.isAvailable ? 'Currently sold out' : itemError,
        productName: product.name,
        productSlug: product.slug,
        productImage: product.imageUrl,
        isVeg: product.isVeg,
        lineTotal: liveUnitPrice * item.quantity,
      };
    })
    .filter(Boolean) as Array<Record<string, unknown> & { lineTotal: number; unavailable: boolean }>;

  const orderableItems = cart.items.filter((i) => {
    const product = store.products.find(
      (p) => p.id === i.productId && !(p as { archivedAt?: string | null }).archivedAt,
    );
    return product && product.isAvailable;
  });

  if (enriched.length === 0) {
    return {
      cart: { id: cart.id, couponCode: null, items: [] },
      totals: { subtotal: 0, discount: 0, tax: 0, deliveryCharge: 0, totalAmount: 0, appliedCoupon: null, couponError: null },
      hasPriceChanges: false,
      hasUnavailableItems,
    };
  }

  try {
    const totals = calculateOrderTotals(
      orderableItems.map((i) => ({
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
      hasPriceChanges,
      hasUnavailableItems,
    };
  } catch (err) {
    return {
      cart: { id: cart.id, couponCode: cart.couponCode, items: enriched },
      totals: {
        subtotal: enriched.filter((i) => !i.unavailable).reduce((s, i) => s + (i?.lineTotal || 0), 0),
        discount: 0,
        tax: 0,
        deliveryCharge: 0,
        totalAmount: enriched.filter((i) => !i.unavailable).reduce((s, i) => s + (i?.lineTotal || 0), 0),
        appliedCoupon: null,
        couponError: err instanceof Error ? err.message : 'Error calculating totals',
      },
      hasPriceChanges,
      hasUnavailableItems,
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
  const targetSig = cartLineSignature({
    productId,
    selectedVariant: variant,
    selectedAddons: Array.isArray(selectedAddons) ? selectedAddons : [],
    selectedCustomizations: validatedCust.resolved,
    extraCheese: Boolean(extraCheese),
    spiceLevel: spiceLevel || null,
    specialInstructions: String(specialInstructions || '').trim(),
  });
  const existing = cart.items.find(
    (i) => cartLineSignature(i as Parameters<typeof cartLineSignature>[0]) === targetSig,
  );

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

router.post('/acknowledge-prices', optionalAuth, (req: AuthRequest, res) => {
  const orderType = req.body?.orderType === 'PICKUP' ? 'PICKUP' : 'DELIVERY';
  const store = db.get();
  const cart = getOrCreateCart(getOwnerKey(req));
  cart.items = cart.items.filter((item) => {
    const p = store.products.find(
      (prod) => prod.id === item.productId && !(prod as { archivedAt?: string | null }).archivedAt,
    );
    return p && p.isAvailable;
  });
  for (const item of cart.items) {
    const product = store.products.find((p) => p.id === item.productId);
    if (!product) continue;
    try {
      const custRes = validateAndPriceCustomizations(
        product,
        (item as { selectedCustomizations?: Array<{ groupId: string; optionId: string }> }).selectedCustomizations || [],
      );
      item.unitPrice = computeUnitPrice(
        product,
        custRes.resolved.length > 0 ? null : item.selectedVariant,
        item.selectedAddons || [],
        Boolean(item.extraCheese),
        custRes.extraPrice,
      );
    } catch {
      // leave for buildCartResponse warning
    }
  }
  cart.updatedAt = new Date().toISOString();
  db.save();
  res.json(buildCartResponse(cart, orderType));
});

router.post('/merge', requireAuth, (req: AuthRequest, res) => {
  const sid = String(req.headers['x-cart-session'] || req.body?.sessionId || '').trim();
  const mergedCount = mergeGuestCartIntoUser(sid, req.user!.userId);
  const cart = getOrCreateCart(`user:${req.user!.userId}`);
  const orderType = req.body?.orderType === 'PICKUP' ? 'PICKUP' : 'DELIVERY';
  res.json({ mergedCount, ...buildCartResponse(cart, orderType) });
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
