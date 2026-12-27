import { create } from 'zustand';
import { api, getApiBase } from './api';
import type { Settings } from '../types';

export interface SiteContentData {
  heroLabel: string;
  heroHeading: string;
  heroSubheading: string;
  promoBanner: string;
  aboutStory: string;
  instagramUrl: string;
  twitterUrl: string;
}

type CatalogListener = (payload: { resource?: string; action?: string; id?: string }) => void;

let catalogSource: EventSource | null = null;
const catalogListeners = new Set<CatalogListener>();

function ensureCatalogStream() {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;
  if (catalogSource) return;

  const base = getApiBase();
  try {
    catalogSource = new EventSource(`${base}/api/events`);
    catalogSource.addEventListener('catalog:updated', (ev) => {
      let data: { resource?: string; action?: string; id?: string } = {};
      try {
        data = JSON.parse((ev as MessageEvent).data || '{}');
      } catch {
        // ignore parse error
      }
      for (const listener of catalogListeners) {
        listener(data);
      }
    });
    catalogSource.onerror = () => {
      // Browser EventSource auto-reconnects; no spam needed
    };
  } catch {
    catalogSource = null;
  }
}

export function subscribeCatalogUpdates(listener: CatalogListener): () => void {
  catalogListeners.add(listener);
  ensureCatalogStream();
  return () => {
    catalogListeners.delete(listener);
  };
}

export function subscribeOrderEvents(
  orderIdOrNumber: string,
  onUpdate: (payload: { orderId?: string; status?: string; paymentStatus?: string }) => void,
): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined' || !orderIdOrNumber) {
    return () => {};
  }
  const base = getApiBase();
  const es = new EventSource(`${base}/api/orders/${encodeURIComponent(orderIdOrNumber)}/events`);
  es.addEventListener('order:updated', (ev) => {
    try {
      onUpdate(JSON.parse((ev as MessageEvent).data || '{}'));
    } catch {
      onUpdate({});
    }
  });
  return () => {
    es.close();
  };
}

export function subscribeAdminEvents(
  token: string,
  onEvent: (eventName: string, payload: Record<string, unknown>) => void,
): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined' || !token) {
    return () => {};
  }
  const base = getApiBase();
  const es = new EventSource(`${base}/api/admin/events?token=${encodeURIComponent(token)}`);
  const events = ['order:created', 'order:updated', 'reservation:created', 'reservation:updated', 'customer:registered'];
  for (const evName of events) {
    es.addEventListener(evName, (ev) => {
      try {
        onEvent(evName, JSON.parse((ev as MessageEvent).data || '{}'));
      } catch {
        onEvent(evName, {});
      }
    });
  }
  return () => {
    es.close();
  };
}

interface SiteState {
  settings: Settings | null;
  content: SiteContentData | null;
  loaded: boolean;
  fetchSiteData: () => Promise<void>;
}

export const useSiteStore = create<SiteState>((set) => ({
  settings: null,
  content: null,
  loaded: false,
  fetchSiteData: async () => {
    try {
      const data = await api<{ settings: Settings; content: SiteContentData }>(
        '/api/menu/site-content',
      );
      set({ settings: data.settings, content: data.content, loaded: true });
    } catch {
      set({ loaded: true });
    }
  },
}));
