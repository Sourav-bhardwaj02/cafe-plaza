import { create } from 'zustand';
import { api } from '../lib/api';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  init: () => Promise<void>;
  setSession: (token: string, user: User) => void;
  logout: () => void;
  toggleFavourite: (productId: string) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: localStorage.getItem('plaza_token'),
  loading: true,

  init: async () => {
    const token = localStorage.getItem('plaza_token');
    if (!token) {
      set({ user: null, loading: false });
      return;
    }
    try {
      const data = await api<{ user: User }>('/api/auth/me');
      set({ user: data.user, token, loading: false });
    } catch {
      localStorage.removeItem('plaza_token');
      set({ user: null, token: null, loading: false });
    }
  },

  setSession: (token, user) => {
    localStorage.setItem('plaza_token', token);
    set({ token, user, loading: false });
    // Notify cart store to refresh account-backed merged cart across devices
    window.dispatchEvent(new CustomEvent('plaza:auth-changed'));
  },

  logout: () => {
    api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    localStorage.removeItem('plaza_token');
    set({ token: null, user: null });
    window.dispatchEvent(new CustomEvent('plaza:auth-changed'));
  },

  toggleFavourite: async (productId: string) => {
    const current = get().user;
    if (!current) return;
    const data = await api<{ favouriteIds: string[] }>(`/api/profile/favourites/${productId}`, {
      method: 'POST',
    });
    set({ user: { ...current, favouriteIds: data.favouriteIds } });
  },
}));

if (typeof window !== 'undefined') {
  window.addEventListener('plaza:auth-expired', () => {
    localStorage.removeItem('plaza_token');
    useAuthStore.setState({ token: null, user: null, loading: false });
  });
}
