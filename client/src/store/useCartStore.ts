import { create } from 'zustand';
import { api } from '../lib/api';
import type { CartItem, CartTotals } from '../types';

interface AddToCartPayload {
  productId: string;
  quantity?: number;
  selectedVariant?: string | null;
  selectedAddons?: string[];
  selectedCustomizations?: Array<{ groupId: string; optionId: string }>;
  extraCheese?: boolean;
  spiceLevel?: string | null;
  specialInstructions?: string;
}

interface CartState {
  items: CartItem[];
  totals: CartTotals;
  couponCode: string | null;
  isOpen: boolean;
  loading: boolean;
  setOpen: (open: boolean) => void;
  fetchCart: (orderType?: 'DELIVERY' | 'PICKUP') => Promise<void>;
  addItem: (payload: AddToCartPayload, openDrawer?: boolean) => Promise<void>;
  updateQty: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<{ ok: boolean; error?: string }>;
  clearCart: () => Promise<void>;
}

const emptyTotals: CartTotals = {
  subtotal: 0,
  discount: 0,
  tax: 0,
  deliveryCharge: 0,
  totalAmount: 0,
  appliedCoupon: null,
  couponError: null,
};

export const useCartStore = create<CartState>((set) => ({
  items: [],
  totals: emptyTotals,
  couponCode: null,
  isOpen: false,
  loading: false,

  setOpen: (open) => set({ isOpen: open }),

  fetchCart: async (orderType = 'DELIVERY') => {
    try {
      const data = await api<{
        cart: { couponCode: string | null; items: CartItem[] };
        totals: CartTotals;
      }>(`/api/cart?orderType=${orderType}`);
      set({
        items: data.cart.items,
        couponCode: data.cart.couponCode,
        totals: data.totals,
      });
    } catch {
      // ignore offline boot error
    }
  },

  addItem: async (payload, openDrawer = true) => {
    set({ loading: true });
    try {
      const data = await api<{
        cart: { couponCode: string | null; items: CartItem[] };
        totals: CartTotals;
      }>('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      set({
        items: data.cart.items,
        couponCode: data.cart.couponCode,
        totals: data.totals,
        isOpen: openDrawer,
        loading: false,
      });
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  updateQty: async (itemId, quantity) => {
    const data = await api<{
      cart: { couponCode: string | null; items: CartItem[] };
      totals: CartTotals;
    }>(`/api/cart/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    });
    set({
      items: data.cart.items,
      couponCode: data.cart.couponCode,
      totals: data.totals,
    });
  },

  removeItem: async (itemId) => {
    const data = await api<{
      cart: { couponCode: string | null; items: CartItem[] };
      totals: CartTotals;
    }>(`/api/cart/items/${itemId}`, { method: 'DELETE' });
    set({
      items: data.cart.items,
      couponCode: data.cart.couponCode,
      totals: data.totals,
    });
  },

  applyCoupon: async (code) => {
    try {
      const data = await api<{
        cart: { couponCode: string | null; items: CartItem[] };
        totals: CartTotals;
      }>('/api/cart/coupon', {
        method: 'POST',
        body: JSON.stringify({ code }),
      });
      set({
        items: data.cart.items,
        couponCode: data.cart.couponCode,
        totals: data.totals,
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Invalid coupon' };
    }
  },

  clearCart: async () => {
    await api('/api/cart/clear', { method: 'DELETE' });
    set({ items: [], couponCode: null, totals: emptyTotals });
  },
}));
