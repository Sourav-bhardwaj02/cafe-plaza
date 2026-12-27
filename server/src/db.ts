import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createSeedData } from './data/seedData.js';
import {
  defaultCustomizationGroups,
  getDefaultGroupIdsForCategory,
  type CustomizationGroupRecord,
  type SelectedCustomizationRecord,
} from './data/customizationsSeed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUNDLED_STORE_PATH = path.resolve(__dirname, '../data/plaza-store.json');
const IS_VERCEL = process.env.VERCEL === '1';
// Vercel's deployment bundle filesystem is read-only; use /tmp for writable runtime storage
const STORE_PATH = process.env.PLAZA_STORE_PATH
  ? path.resolve(process.env.PLAZA_STORE_PATH)
  : IS_VERCEL
    ? '/tmp/plaza-store.json'
    : BUNDLED_STORE_PATH;

export interface DiningTableRecord {
  id: string;
  tableNumber: string;
  name: string;
  capacity: number;
  zone: string;
  isActive: boolean;
}

export interface ReservationRecord {
  id: string;
  bookingCode: string;
  tableId: string;
  tableNumber: string;
  tableName: string;
  userId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  date: string;
  timeSlot: string;
  durationMins: number;
  guests: number;
  specialRequests?: string;
  preOrderItems?: Array<{ productId: string; name: string; quantity: number; price: number }>;
  status: 'CONFIRMED' | 'SEATED' | 'COMPLETED' | 'CANCELLED';
  createdAt: string;
  updatedAt: string;
}

const defaultTables: DiningTableRecord[] = [
  { id: 'tbl_1', tableNumber: 'T1', name: 'Window Nook 1', capacity: 2, zone: 'Window', isActive: true },
  { id: 'tbl_2', tableNumber: 'T2', name: 'Window Nook 2', capacity: 2, zone: 'Window', isActive: true },
  { id: 'tbl_3', tableNumber: 'T3', name: 'Espresso Bar Booth', capacity: 4, zone: 'Main Hall', isActive: true },
  { id: 'tbl_4', tableNumber: 'T4', name: 'Olive Tree Table', capacity: 4, zone: 'Main Hall', isActive: true },
  { id: 'tbl_5', tableNumber: 'T5', name: 'Patio Terrace 1', capacity: 4, zone: 'Patio', isActive: true },
  { id: 'tbl_6', tableNumber: 'T6', name: 'Lounge Corner', capacity: 6, zone: 'Lounge', isActive: true },
  { id: 'tbl_7', tableNumber: 'T7', name: 'Family Hearth', capacity: 6, zone: 'Main Hall', isActive: true },
  { id: 'tbl_8', tableNumber: 'T8', name: 'Private Tasting Room', capacity: 8, zone: 'Private', isActive: true },
];

export interface InventoryItemRecord {
  id: string;
  name: string;
  unit: string;
  quantity: number;
  lowStockThreshold: number;
  supplier: string;
  lastUpdated: string;
}

export interface ActivityLogRecord {
  id: string;
  adminEmail: string;
  action: string;
  target: string;
  details?: string;
  createdAt: string;
}

export interface SiteContentRecord {
  heroLabel: string;
  heroHeading: string;
  heroSubheading: string;
  promoBanner: string;
  aboutStory: string;
  instagramUrl: string;
  twitterUrl: string;
}

const defaultInventory: InventoryItemRecord[] = [
  { id: 'inv_1', name: 'Chikmagalur Arabica Beans', unit: 'kg', quantity: 14.5, lowStockThreshold: 5, supplier: 'Estates Roasters', lastUpdated: new Date().toISOString() },
  { id: 'inv_2', name: 'Oat Milk Barista Edition', unit: 'L', quantity: 8, lowStockThreshold: 10, supplier: 'Urban Pantry', lastUpdated: new Date().toISOString() },
  { id: 'inv_3', name: 'Sourdough Flour (00)', unit: 'kg', quantity: 22, lowStockThreshold: 8, supplier: 'Artisan Mills', lastUpdated: new Date().toISOString() },
  { id: 'inv_4', name: 'Fresh Burrata Balls', unit: 'pcs', quantity: 6, lowStockThreshold: 12, supplier: 'Caseificio India', lastUpdated: new Date().toISOString() },
  { id: 'inv_5', name: 'Brioche Burger Buns', unit: 'pcs', quantity: 42, lowStockThreshold: 15, supplier: 'Bandra Bakehouse', lastUpdated: new Date().toISOString() },
  { id: 'inv_6', name: 'Belgian 70% Couverture', unit: 'kg', quantity: 3.5, lowStockThreshold: 4, supplier: 'ChocoCraft Imports', lastUpdated: new Date().toISOString() },
];

const defaultSiteContent: SiteContentRecord = {
  heroLabel: 'YOUR DAILY DOSE OF HAPPINESS',
  heroHeading: 'GOOD FOOD. GREAT MOOD.',
  heroSubheading: 'Freshly prepared, beautifully served. Experience your favourite flavours at Food Plaza.',
  promoBanner: 'Use code PLAZA20 for 20% off your first online order!',
  aboutStory: 'Born from a love for Japanese minimalist coffee bars and warm European bistros, FOOD PLAZA brings together precision roasting, honest ingredients, and serene design.',
  instagramUrl: 'https://instagram.com',
  twitterUrl: 'https://twitter.com',
};

export interface IdempotencyRecord {
  key: string;
  orderId: string;
  createdAt: string;
}

export type StoreData = ReturnType<typeof createSeedData> & {
  customizationGroups: CustomizationGroupRecord[];
  tables: DiningTableRecord[];
  reservations: ReservationRecord[];
  inventory: InventoryItemRecord[];
  activityLogs: ActivityLogRecord[];
  siteContent: SiteContentRecord;
  idempotencyKeys: IdempotencyRecord[];
};

export type { CustomizationGroupRecord, SelectedCustomizationRecord };

let lockChain: Promise<unknown> = Promise.resolve();

/**
 * Serializes critical async/sync mutations (e.g., reservation conflict check, order creation,
 * stock adjustments) so concurrent requests cannot race or double-book.
 */
export function withDbLock<T>(fn: () => T | Promise<T>): Promise<T> {
  const run = lockChain.then(() => fn(), () => fn());
  lockChain = run.catch(() => {});
  return run;
}

class PlazaStore {
  private data: StoreData;

  constructor() {
    this.data = this.load();
  }

  private hydrate(raw: ReturnType<typeof createSeedData> & { customizationGroups?: CustomizationGroupRecord[]; tables?: DiningTableRecord[]; reservations?: ReservationRecord[]; idempotencyKeys?: IdempotencyRecord[] }): StoreData {
    const store = raw as StoreData;
    if (!Array.isArray(store.idempotencyKeys)) {
      store.idempotencyKeys = [];
    }
    if (!Array.isArray(store.customizationGroups) || store.customizationGroups.length === 0) {
      store.customizationGroups = structuredClone(defaultCustomizationGroups);
    }
    if (!Array.isArray(store.tables) || store.tables.length === 0) {
      store.tables = structuredClone(defaultTables);
    }
    if (!Array.isArray(store.reservations)) {
      store.reservations = [];
    }
    if (!Array.isArray(store.inventory) || store.inventory.length === 0) {
      store.inventory = structuredClone(defaultInventory);
    }
    if (!Array.isArray(store.activityLogs)) {
      store.activityLogs = [
        {
          id: 'log_init_1',
          adminEmail: 'system@plazacafe.in',
          action: 'SYSTEM_BOOT',
          target: 'Food Plaza Admin',
          details: 'Admin management system initialized',
          createdAt: new Date().toISOString(),
        },
      ];
    }
    if (!store.siteContent) {
      store.siteContent = { ...defaultSiteContent };
    }
    store.products = store.products.map((p) => {
      const rec = p as typeof p & {
        customizationEnabled?: boolean;
        customizationGroupIds?: string[];
        isFeatured?: boolean;
      };
      const defaultIds = getDefaultGroupIdsForCategory(rec.categorySlug);
      return {
        ...rec,
        isFeatured: rec.isFeatured ?? rec.isSignature ?? false,
        customizationEnabled:
          rec.customizationEnabled !== undefined ? rec.customizationEnabled : defaultIds.length > 0,
        customizationGroupIds:
          Array.isArray(rec.customizationGroupIds) ? rec.customizationGroupIds : defaultIds,
      };
    });
    return store;
  }

  private load(): StoreData {
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, 'utf-8');
        const parsed = JSON.parse(raw);
        const hydrated = this.hydrate(parsed);
        this.persist(hydrated);
        return hydrated;
      }
      if (IS_VERCEL && fs.existsSync(BUNDLED_STORE_PATH)) {
        const raw = fs.readFileSync(BUNDLED_STORE_PATH, 'utf-8');
        const parsed = JSON.parse(raw);
        const hydrated = this.hydrate(parsed);
        this.persist(hydrated);
        return hydrated;
      }
    } catch (err) {
      console.warn('[DB] Failed to load existing store, re-seeding:', err);
    }
    const seeded = this.hydrate(createSeedData());
    this.persist(seeded);
    return seeded;
  }

  private persist(data: StoreData = this.data) {
    const dir = path.dirname(STORE_PATH);
    const tmpPath = `${STORE_PATH}.tmp.${process.pid}.${Date.now()}`;
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const serialized = JSON.stringify(data, null, 2);
      const fd = fs.openSync(tmpPath, 'w');
      try {
        fs.writeFileSync(fd, serialized, 'utf-8');
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
      fs.renameSync(tmpPath, STORE_PATH);
    } catch (err) {
      try {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      } catch {
        // ignore cleanup error
      }
      console.error('[DB] Failed to persist store atomically:', err);
    }
  }

  public get(): StoreData {
    return this.data;
  }

  public save() {
    this.persist(this.data);
  }

  public reset() {
    this.data = this.hydrate(createSeedData());
    this.persist(this.data);
  }
}

export const db = new PlazaStore();

export const genId = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export const nextOrderNumber = () => {
  const count = db.get().orders.length + 1001;
  return `PLZ-${new Date().getFullYear()}-${count}`;
};

export const logActivity = (
  adminEmail: string,
  action: string,
  target: string,
  details?: string,
) => {
  const store = db.get();
  store.activityLogs.unshift({
    id: genId('log'),
    adminEmail: adminEmail || 'admin@plazacafe.in',
    action,
    target,
    details,
    createdAt: new Date().toISOString(),
  });
  if (store.activityLogs.length > 200) {
    store.activityLogs = store.activityLogs.slice(0, 200);
  }
  db.save();
};

export const cartLineSignature = (item: {
  productId: string;
  selectedVariant?: string | null;
  selectedAddons?: string[];
  selectedCustomizations?: Array<{ groupId: string; optionId: string }>;
  extraCheese?: boolean;
  spiceLevel?: string | null;
  specialInstructions?: string;
}) => {
  const addonsKey = [...(item.selectedAddons || [])].sort().join('|');
  const custKey = (item.selectedCustomizations || [])
    .map((c) => `${c.groupId}:${c.optionId}`)
    .sort()
    .join('|');
  return [
    item.productId,
    item.selectedVariant || '',
    addonsKey,
    custKey,
    item.extraCheese ? '1' : '0',
    item.spiceLevel || '',
    String(item.specialInstructions || '').trim(),
  ].join('::');
};

/**
 * Merges a guest session cart (`sess:<sessionId>`) into an authenticated user cart
 * (`user:<userId>`), deduplicating identical customized lines and skipping unavailable products.
 */
export const mergeGuestCartIntoUser = (sessionId: string | undefined, userId: string): number => {
  const cleanSid = String(sessionId || '').trim();
  if (!cleanSid || cleanSid === 'anonymous') return 0;

  const store = db.get();
  const guestKey = `sess:${cleanSid}`;
  const userKey = `user:${userId}`;
  const guestCart = store.carts.find((c) => c.ownerKey === guestKey);
  if (!guestCart || guestCart.items.length === 0) return 0;

  let userCart = store.carts.find((c) => c.ownerKey === userKey);
  if (!userCart) {
    userCart = {
      id: genId('cart'),
      ownerKey: userKey,
      couponCode: guestCart.couponCode || null,
      items: [],
      updatedAt: new Date().toISOString(),
    };
    store.carts.push(userCart);
  }

  let mergedCount = 0;
  for (const gItem of guestCart.items) {
    const product = store.products.find(
      (p) => p.id === gItem.productId && !(p as { archivedAt?: string | null }).archivedAt,
    );
    if (!product || !product.isAvailable) continue;

    const gSig = cartLineSignature(gItem as Parameters<typeof cartLineSignature>[0]);
    const match = userCart.items.find(
      (uItem) => cartLineSignature(uItem as Parameters<typeof cartLineSignature>[0]) === gSig,
    );
    if (match) {
      match.quantity = Math.min(50, match.quantity + Math.max(1, gItem.quantity));
    } else {
      userCart.items.push({ ...gItem, id: genId('ci') });
    }
    mergedCount += 1;
  }

  if (!userCart.couponCode && guestCart.couponCode) {
    userCart.couponCode = guestCart.couponCode;
  }
  userCart.updatedAt = new Date().toISOString();

  // Clear guest cart after merging so re-login won't double-merge
  guestCart.items = [];
  guestCart.couponCode = null;
  guestCart.updatedAt = new Date().toISOString();
  db.save();
  return mergedCount;
};
