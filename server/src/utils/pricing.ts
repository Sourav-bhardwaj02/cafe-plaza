import { db, type SelectedCustomizationRecord } from '../db.js';
import type { ProductRecord } from '../data/seedData.js';

export interface PricedItemInput {
  productId: string;
  quantity: number;
  selectedVariant?: string | null;
  selectedAddons?: string[];
  extraCheese?: boolean;
  spiceLevel?: string | null;
  specialInstructions?: string;
  selectedCustomizations?: Array<{
    groupId: string;
    optionId: string;
  }>;
}

export const EXTRA_CHEESE_PRICE = 55;

export function resolveProductCustomizations(product: ProductRecord) {
  const store = db.get();
  const p = product as ProductRecord & {
    customizationEnabled?: boolean;
    customizationGroupIds?: string[];
  };
  if (!p.customizationEnabled) return [];
  const ids = p.customizationGroupIds || [];
  return store.customizationGroups.filter((g) => g.isActive && ids.includes(g.id));
}

export function validateAndPriceCustomizations(
  product: ProductRecord,
  selections: Array<{ groupId: string; optionId: string }> = [],
): { resolved: SelectedCustomizationRecord[]; extraPrice: number } {
  const groups = resolveProductCustomizations(product);
  if (groups.length === 0) {
    return { resolved: [], extraPrice: 0 };
  }

  const byGroup = new Map<string, string[]>();
  for (const s of selections) {
    const arr = byGroup.get(s.groupId) || [];
    if (!arr.includes(s.optionId)) arr.push(s.optionId);
    byGroup.set(s.groupId, arr);
  }

  const resolved: SelectedCustomizationRecord[] = [];
  let extraPrice = 0;

  for (const group of groups) {
    const pickedIds = byGroup.get(group.id) || [];
    const effectiveMin = group.isRequired ? Math.max(1, group.minSelect) : group.minSelect;

    if (pickedIds.length < effectiveMin) {
      // Auto-select default option if missing during quick-add
      const defaultOpt = group.options.find((o) => o.isDefault && o.isAvailable !== false) || group.options[0];
      if (effectiveMin === 1 && pickedIds.length === 0 && defaultOpt) {
        resolved.push({
          groupId: group.id,
          groupName: group.name,
          optionId: defaultOpt.id,
          optionName: defaultOpt.name,
          price: defaultOpt.price,
        });
        extraPrice += defaultOpt.price;
        continue;
      }
      throw new Error(`Please select at least ${effectiveMin} option(s) for ${group.name}`);
    }
    if (group.maxSelect > 0 && pickedIds.length > group.maxSelect) {
      throw new Error(`You can select at most ${group.maxSelect} option(s) for ${group.name}`);
    }

    for (const optId of pickedIds) {
      const opt = group.options.find((o) => o.id === optId);
      if (!opt) continue;
      if (opt.isAvailable === false) {
        throw new Error(`${opt.name} is currently unavailable`);
      }
      resolved.push({
        groupId: group.id,
        groupName: group.name,
        optionId: opt.id,
        optionName: opt.name,
        price: opt.price,
      });
      extraPrice += opt.price;
    }
  }

  return { resolved, extraPrice };
}

export function computeUnitPrice(
  product: ProductRecord,
  selectedVariant?: string | null,
  selectedAddons: string[] = [],
  extraCheese = false,
  customizationExtra = 0,
): number {
  let price = product.price;
  if (selectedVariant) {
    const variant = product.variants.find((v) => v.name === selectedVariant);
    if (variant) price += variant.priceDelta;
  }
  for (const addonName of selectedAddons) {
    const addon = product.addons.find((a) => a.name === addonName);
    if (addon) price += addon.price;
  }
  if (extraCheese) {
    price += EXTRA_CHEESE_PRICE;
  }
  price += customizationExtra;
  return Math.round(price);
}

export function calculateOrderTotals(
  items: PricedItemInput[],
  orderType: 'DELIVERY' | 'PICKUP' = 'DELIVERY',
  couponCode?: string | null,
) {
  const store = db.get();
  const settings = store.settings;

  const detailedItems = items.map((item) => {
    const product = store.products.find((p) => p.id === item.productId);
    if (!product) {
      throw new Error(`Product not found: ${item.productId}`);
    }
    if (!product.isAvailable) {
      throw new Error(`${product.name} is currently unavailable`);
    }
    const qty = Math.max(1, Math.min(50, Math.floor(item.quantity)));
    const { resolved, extraPrice } = validateAndPriceCustomizations(
      product,
      item.selectedCustomizations || [],
    );
    const unitPrice = computeUnitPrice(
      product,
      resolved.length > 0 ? null : item.selectedVariant,
      item.selectedAddons || [],
      Boolean(item.extraCheese),
      extraPrice,
    );
    return {
      product,
      quantity: qty,
      unitPrice,
      totalPrice: unitPrice * qty,
      selectedVariant: resolved.length > 0 ? null : item.selectedVariant || product.variants[0]?.name || null,
      selectedAddons: item.selectedAddons || [],
      selectedCustomizations: resolved,
      extraCheese: Boolean(item.extraCheese),
      spiceLevel: item.spiceLevel || null,
      specialInstructions: (item.specialInstructions || '').slice(0, 240),
    };
  });

  const subtotal = detailedItems.reduce((sum, i) => sum + i.totalPrice, 0);

  let discount = 0;
  let appliedCoupon: string | null = null;
  let couponError: string | null = null;

  if (couponCode && couponCode.trim()) {
    const normalized = couponCode.trim().toUpperCase();
    const coupon = store.coupons.find((c) => c.code.toUpperCase() === normalized);
    if (!coupon || !coupon.isActive) {
      couponError = 'Invalid or inactive coupon code';
    } else if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
      couponError = 'This coupon has expired';
    } else if (subtotal < coupon.minOrderValue) {
      couponError = `Minimum order value ₹${coupon.minOrderValue} required for ${coupon.code}`;
    } else {
      const rawDiscount = (subtotal * coupon.discountPercent) / 100;
      discount = Math.round(Math.min(rawDiscount, coupon.maxDiscount));
      appliedCoupon = coupon.code;
    }
  }

  const taxableAmount = Math.max(0, subtotal - discount);
  const tax = Math.round((taxableAmount * settings.taxPercent) / 100);

  let deliveryCharge = 0;
  if (orderType === 'DELIVERY' && subtotal > 0) {
    deliveryCharge = subtotal >= settings.freeDeliveryAbove ? 0 : settings.deliveryCharge;
  }

  const totalAmount = Math.max(0, taxableAmount + tax + deliveryCharge);

  return {
    detailedItems,
    subtotal,
    discount,
    tax,
    deliveryCharge,
    totalAmount,
    appliedCoupon,
    couponError,
  };
}
