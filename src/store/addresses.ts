import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Address = { id: string; label: string; detail: string; city: string; isDefault?: boolean };

const KEY = 'b2b-addresses-v1';

const SEED: Address[] = [
  { id: 'a1', label: 'Main Warehouse', detail: 'Plot 14 Industrial Rd', city: 'Dar es Salaam', isDefault: true },
  { id: 'a2', label: 'Upcountry Branch', detail: 'Shop 8 Market St', city: 'Arusha' },
];

type AddrState = {
  list: Address[];
  defaultId: string | null;
  load: () => Promise<void>;
  setDefault: (id: string) => Promise<void>;
};

export const useAddresses = create<AddrState>((set, get) => ({
  list: SEED,
  defaultId: 'a1',
  load: async () => {
    const raw = await AsyncStorage.getItem(KEY).catch(() => null);
    if (raw) {
      const list = JSON.parse(raw) as Address[];
      set({ list, defaultId: list.find((a) => a.isDefault)?.id ?? list[0]?.id ?? null });
    }
  },
  setDefault: async (id) => {
    const list = get().list.map((a) => ({ ...a, isDefault: a.id === id }));
    set({ list, defaultId: id });
    await AsyncStorage.setItem(KEY, JSON.stringify(list)).catch(() => {});
  },
}));

export const DELIVERY_SLOTS = [
  { id: 'std', label: 'Standard (2–3 days)', fee: 0, etaDays: 3 },
  { id: 'exp', label: 'Express (next day)', fee: 25, etaDays: 1 },
  { id: 'slot', label: 'Scheduled dock slot', fee: 0, etaDays: 2 },
] as const;
