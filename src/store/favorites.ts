import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'b2b-favorites-v1';
const RECENT_KEY = 'b2b-recent-v1';
const MAX_RECENT = 12;

async function persist(key: string, value: unknown) {
  await AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
}

type FavState = {
  ids: string[];
  hydrated: boolean;
  load: () => Promise<void>;
  toggle: (id: string) => void;
  isFav: (id: string) => boolean;
};

export const useFavorites = create<FavState>((set, get) => ({
  ids: [],
  hydrated: false,
  load: async () => {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      set({ ids: Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [], hydrated: true });
    } catch {
      set({ ids: [], hydrated: true });
    }
  },
  toggle: (id) => {
    const has = get().ids.includes(id);
    const next = has ? get().ids.filter((x) => x !== id) : [...get().ids, id];
    set({ ids: next });
    persist(KEY, next).catch(() => {});
  },
  isFav: (id) => get().ids.includes(id),
}));

type RecentState = {
  ids: string[];
  load: () => Promise<void>;
  push: (id: string) => void;
};

export const useRecent = create<RecentState>((set, get) => ({
  ids: [],
  load: async () => {
    try {
      const raw = await AsyncStorage.getItem(RECENT_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      set({ ids: Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [] });
    } catch {
      set({ ids: [] });
    }
  },
  push: (id) => {
    const next = [id, ...get().ids.filter((x) => x !== id)].slice(0, MAX_RECENT);
    set({ ids: next });
    persist(RECENT_KEY, next).catch(() => {});
  },
}));
