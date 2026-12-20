import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type CartItem = {
  productId: string; sku: string; name: string;
  qty: number; unitPrice: number; // snapshot incl. tier at add time
  moq?: number; packSize?: number; unit?: string; vendorId?: string;
};

const KEY = 'b2b-cart-v1';
// Distinct-line budget: 100 lines × ~200B keeps the persisted cart under ~20KB.
export const MAX_LINES = 100;

export const cartKey = (productId: string, vendorId?: string) => `${productId}::${vendorId ?? ''}`;

type CartState = {
  items: CartItem[];
  hydrated: boolean;
  add: (i: CartItem) => void;
  setQty: (productId: string, qty: number, unitPrice?: number, vendorId?: string) => void;
  remove: (productId: string, vendorId?: string) => void;
  clear: () => void;
  load: () => Promise<void>;
  total: () => number;
  count: () => number;
};

async function persist(items: CartItem[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(items)).catch(() => {});
}

// Offline-first: persisted cart + outbox sync to POST /quotes.
// Conflicts resolved server-side (ERP is source of truth for price/stock).
// Lines are keyed by product+vendor so multi-vendor comparisons stay distinct.
export const useCart = create<CartState>((set, get) => ({
  items: [],
  hydrated: false,
  add: (i) => {
    const s = get();
    const key = cartKey(i.productId, i.vendorId);
    const found = s.items.find((x) => cartKey(x.productId, x.vendorId) === key);
    if (!found && s.items.length >= MAX_LINES) return; // budget guard: cart full
    const next = found
      ? s.items.map((x) => (cartKey(x.productId, x.vendorId) === key ? { ...x, qty: x.qty + i.qty, unitPrice: i.unitPrice } : x))
      : [...s.items, i];
    set({ items: next });
    persist(next).catch(() => {});
  },
  setQty: (productId, qty, unitPrice, vendorId) => {
    const key = vendorId !== undefined ? cartKey(productId, vendorId) : null;
    const next = get().items.map((x) =>
      (key ? cartKey(x.productId, x.vendorId) === key : x.productId === productId)
        ? { ...x, qty: Math.max(0, qty), ...(unitPrice !== undefined ? { unitPrice } : {}) } : x
    ).filter((x) => x.qty > 0);
    set({ items: next });
    persist(next).catch(() => {});
  },
  remove: (productId, vendorId) => {
    const key = vendorId !== undefined ? cartKey(productId, vendorId) : null;
    const next = get().items.filter((x) => (key ? cartKey(x.productId, x.vendorId) !== key : x.productId !== productId));
    set({ items: next });
    persist(next).catch(() => {});
  },
  clear: () => {
    set({ items: [] });
    persist([]).catch(() => {});
  },
  load: async () => {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      // Migrate legacy items stored with `price` -> `unitPrice`.
      const parsed = raw ? JSON.parse(raw) : [];
      const items = (Array.isArray(parsed) ? parsed : []).map((x: any) => ({
        ...x,
        unitPrice: Number(x.unitPrice ?? x.price ?? 0) || 0,
        qty: Math.max(0, Number(x.qty ?? 0) || 0),
      })).filter((x: CartItem) => x.productId && x.qty > 0);
      set({ items, hydrated: true });
    } catch {
      set({ items: [], hydrated: true });
    }
  },
  total: () => get().items.reduce((sum, x) => sum + (Number(x.unitPrice) || 0) * (Number(x.qty) || 0), 0),
  count: () => get().items.reduce((n, i) => n + (Number(i.qty) || 0), 0),
}));
