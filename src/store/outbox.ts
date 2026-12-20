import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { log } from '../utils/logger';

export type OutboxOp = {
  id: string;
  type: 'quote' | 'checkout' | 'approval';
  payload: any;
  createdAt: string;
  retries: number;
};

const KEY = 'b2b-outbox-v1';
// Offline queue budget: entries are small (~1KB), 100 caps storage at ~100KB
// on devices that stay offline for weeks.
export const MAX_OPS = 100;

type OutboxState = {
  ops: OutboxOp[];
  enqueue: (op: Omit<OutboxOp, 'id' | 'createdAt' | 'retries'>) => Promise<void>;
  remove: (id: string) => Promise<void>;
  bumpRetry: (id: string) => Promise<void>;
  clear: () => Promise<void>;
  load: () => Promise<void>;
};

export const useOutbox = create<OutboxState>((set, get) => ({
  ops: [],
  enqueue: async (op) => {
    const entry: OutboxOp = {
      ...op,
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      createdAt: new Date().toISOString(),
      retries: 0,
    };
    let next = [...get().ops, entry];
    // Bound queue growth: shed oldest first, never drop the entry just added.
    if (next.length > MAX_OPS) {
      const dropped = next.slice(0, next.length - MAX_OPS);
      next = next.slice(next.length - MAX_OPS);
      log('outbox.shed', { dropped: dropped.length });
    }
    set({ ops: next });
    await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
    log('outbox.enqueue', { type: entry.type, id: entry.id });
  },
  remove: async (id) => {
    const next = get().ops.filter((o) => o.id !== id);
    set({ ops: next });
    await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  },
  bumpRetry: async (id) => {
    const next = get().ops.map((o) => (o.id === id ? { ...o, retries: o.retries + 1 } : o));
    set({ ops: next });
    await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  },
  clear: async () => {
    set({ ops: [] });
    await AsyncStorage.setItem(KEY, JSON.stringify([])).catch(() => {});
  },
  load: async () => {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        set({ ops: Array.isArray(parsed) ? parsed : [] });
      }
    } catch {
      set({ ops: [] });
    }
  },
}));
