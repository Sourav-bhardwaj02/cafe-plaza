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

interface CartResponsePayload {
  cart: { couponCode: string | null; items: CartItem[] };
  totals: CartTotals;
  hasPriceChanges?: boolean;
  hasUnavailableItems?: boolean;
}

interface CartState {
  items: CartItem[];
  totals: CartTotals;
  couponCode: string | null;
  hasPriceChanges: boolean;
  hasUnavailableItems: boolean;
  lastOrderType: 'DELIVERY' | 'PICKUP';
  isOpen: boolean;
  loading: boolean;
  setOpen: (open: boolean) => void;
  fetchCart: (orderType?: 'DELIVERY' | 'PICKUP') => Promise<void>;
  acknowledgePrices: () => Promise<void>;
  addItem: (payload: AddToCartPayload, openDrawer?: boolean) => Promise<void>;
  updateQty: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<{ ok: boolean; error?: string }>;
  lastAddedAt: number;
  lastAddedLabel: string | null;
  clearToast: () => void;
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

const applyCartResponse = (data: CartResponsePayload) => ({
  items: data.cart.items,
  couponCode: data.cart.couponCode,
  totals: data.totals,
  hasPriceChanges: Boolean(data.hasPriceChanges),
  hasUnavailableItems: Boolean(data.hasUnavailableItems),
});

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  totals: emptyTotals,
  couponCode: null,
  hasPriceChanges: false,
  hasUnavailableItems: false,
  lastOrderType: 'DELIVERY',
  isOpen: false,
  loading: false,
  lastAddedAt: 0,
  lastAddedLabel: null,
  clearToast: () => set({ lastAddedLabel: null }),

  setOpen: (open) => set({ isOpen: open }),

  fetchCart: async (orderType) => {
    const type = orderType || get().lastOrderType;
    set({ lastOrderType: type });
    try {
      const data = await api<CartResponsePayload>(`/api/cart?orderType=${type}`);
      set(applyCartResponse(data));
    } catch {
      // keep current state while offline
    }
  },

  acknowledgePrices: async () => {
    const orderType = get().lastOrderType;
    const data = await api<CartResponsePayload>('/api/cart/acknowledge-prices', {
      method: 'POST',
      body: JSON.stringify({ orderType }),
    });
    set(applyCartResponse(data));
  },

  addItem: async (payload, openDrawer = false) => {
    set({ loading: true });
    try {
      const data = await api<CartResponsePayload>('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const addedItem = data.cart.items.find((i) => i.productId === payload.productId);
      set({
        ...applyCartResponse(data),
        isOpen: openDrawer,
        loading: false,
        lastAddedAt: Date.now(),
        lastAddedLabel: addedItem ? `${addedItem.productName} added to cart` : 'Added to cart',
      });
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  updateQty: async (itemId, quantity) => {
    const data = await api<CartResponsePayload>(`/api/cart/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    });
    set(applyCartResponse(data));
  },

  removeItem: async (itemId) => {
    const data = await api<CartResponsePayload>(`/api/cart/items/${itemId}`, {
      method: 'DELETE',
    });
    set(applyCartResponse(data));
  },

  applyCoupon: async (code) => {
    try {
      const data = await api<CartResponsePayload>('/api/cart/coupon', {
        method: 'POST',
        body: JSON.stringify({ code }),
      });
      set(applyCartResponse(data));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Invalid coupon' };
    }
  },

  clearCart: async () => {
    await api('/api/cart/clear', { method: 'DELETE' });
    set({
      items: [],
      couponCode: null,
      totals: emptyTotals,
      hasPriceChanges: false,
      hasUnavailableItems: false,
    });
  },
}));
