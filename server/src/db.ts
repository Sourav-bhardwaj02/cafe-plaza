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
const STORE_PATH = path.resolve(__dirname, '../data/plaza-store.json');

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

export type StoreData = ReturnType<typeof createSeedData> & {
  customizationGroups: CustomizationGroupRecord[];
  tables: DiningTableRecord[];
  reservations: ReservationRecord[];
};

export type { CustomizationGroupRecord, SelectedCustomizationRecord };

class PlazaStore {
  private data: StoreData;

  constructor() {
    this.data = this.load();
  }

  private hydrate(raw: ReturnType<typeof createSeedData> & { customizationGroups?: CustomizationGroupRecord[]; tables?: DiningTableRecord[]; reservations?: ReservationRecord[] }): StoreData {
    const store = raw as StoreData;
    if (!Array.isArray(store.customizationGroups) || store.customizationGroups.length === 0) {
      store.customizationGroups = structuredClone(defaultCustomizationGroups);
    }
    if (!Array.isArray(store.tables) || store.tables.length === 0) {
      store.tables = structuredClone(defaultTables);
    }
    if (!Array.isArray(store.reservations)) {
      store.reservations = [];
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
    } catch (err) {
      console.warn('[DB] Failed to load existing store, re-seeding:', err);
    }
    const seeded = this.hydrate(createSeedData());
    this.persist(seeded);
    return seeded;
  }

  private persist(data: StoreData = this.data) {
    try {
      const dir = path.dirname(STORE_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.error('[DB] Failed to persist store:', err);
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
