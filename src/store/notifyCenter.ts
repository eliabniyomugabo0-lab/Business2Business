import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type CenterItem = {
  id: string;
  title: string;
  body: string;
  at: string; // ISO timestamp
  kind: 'order' | 'chat' | 'stock' | 'system';
  read: boolean;
};

const KEY = 'b2b-notify-center-v1';
const MAX_ITEMS = 100;

async function persist(items: CenterItem[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(items)).catch(() => {});
}

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

type CenterState = {
  items: CenterItem[];
  hydrated: boolean;
  load: () => Promise<void>;
  push: (i: Omit<CenterItem, 'id' | 'at' | 'read'> & { at?: string }) => void;
  markAllRead: () => void;
  markRead: (id: string) => void;
  clear: () => void;
  unread: () => number;
};

export const useNotifyCenter = create<CenterState>((set, get) => ({
  items: [],
  hydrated: false,
  load: async () => {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      set({ items: Array.isArray(parsed) ? parsed : [], hydrated: true });
    } catch {
      set({ items: [], hydrated: true });
    }
  },
  push: (i) => {
    const next = [
      { ...i, id: uid(), at: i.at ?? new Date().toISOString(), read: false },
      ...get().items,
    ].slice(0, MAX_ITEMS);
    set({ items: next });
    persist(next).catch(() => {});
  },
  markAllRead: () => {
    const next = get().items.map((x) => ({ ...x, read: true }));
    set({ items: next });
    persist(next).catch(() => {});
  },
  markRead: (id) => {
    const next = get().items.map((x) => (x.id === id ? { ...x, read: true } : x));
    set({ items: next });
    persist(next).catch(() => {});
  },
  clear: () => {
    set({ items: [] });
    persist([]).catch(() => {});
  },
  unread: () => get().items.filter((x) => !x.read).length,
}));
